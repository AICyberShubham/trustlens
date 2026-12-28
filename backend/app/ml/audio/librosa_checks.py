"""Librosa-based audio forensics.

Real, deterministic signals:
- Spectral rolloff / centroid variance (synthetic speech tends to have
  narrower bandwidth and more uniform spectrum).
- MFCC delta variance (natural speech has richer coarticulation).
- Silence pattern regularity.
- Pitch (F0) contour naturalness.
"""
from __future__ import annotations

import numpy as np

from app.ml.base import AudioPayload, Detector
from app.models import CheckResult
from app.utils.logging import logger


def _load_librosa():
    try:
        import librosa
        return librosa
    except Exception as exc:
        logger.warning("librosa_load_failed err={}", exc)
        return None


class SpectrogramDetector(Detector):
    id = "spectrogram_analysis"
    name = "Spectrogram Analysis"
    category = "Signal"
    weight = 0.12
    modality = "audio"

    def run(self, payload: AudioPayload) -> CheckResult | None:
        librosa = _load_librosa()
        if librosa is None:
            return None
        y, sr = librosa.load(str(payload.wav_path), sr=16000, mono=True)
        if len(y) < sr // 2:
            return self.make_result(
                score=60, confidence=40,
                evidence=f"Audio too short ({len(y)/sr:.2f}s) for reliable spectrogram analysis.",
            )
        rolloff = librosa.feature.spectral_rolloff(y=y, sr=sr, roll_percent=0.95)[0]
        centroid = librosa.feature.spectral_centroid(y=y, sr=sr)[0]
        # Natural speech: broad rolloff variance across time.
        roll_cov = float(rolloff.std() / (rolloff.mean() + 1e-6))
        cent_cov = float(centroid.std() / (centroid.mean() + 1e-6))
        # Neural TTS vocoders often produce flat rolloff distributions.
        if roll_cov > 0.25 and cent_cov > 0.15:
            score = 82
            verdict = "natural spectral variability"
        elif roll_cov > 0.12:
            score = 60
            verdict = "moderate spectral variability"
        else:
            score = 38
            verdict = "flat spectral profile — consistent with neural vocoders"
        return self.make_result(
            score=score,
            confidence=70,
            evidence=(
                f"Rolloff CoV={roll_cov:.2f}, centroid CoV={cent_cov:.2f} ({verdict})."
            ),
        )


class PitchContourDetector(Detector):
    id = "pitch_contour"
    name = "Pitch Contour Naturalness"
    category = "Prosody"
    weight = 0.10
    modality = "audio"

    def run(self, payload: AudioPayload) -> CheckResult | None:
        librosa = _load_librosa()
        if librosa is None:
            return None
        y, sr = librosa.load(str(payload.wav_path), sr=16000, mono=True)
        try:
            f0, voiced_flag, _ = librosa.pyin(
                y, fmin=librosa.note_to_hz("C2"), fmax=librosa.note_to_hz("C7"), sr=sr,
            )
        except Exception as exc:
            logger.warning("pyin_failed err={}", exc)
            return None
        voiced = f0[~np.isnan(f0)] if f0 is not None else np.array([])
        if voiced.size < 20:
            return self.make_result(
                score=60, confidence=35,
                evidence="Not enough voiced frames for pitch analysis.",
            )
        cov = float(voiced.std() / (voiced.mean() + 1e-6))
        # Natural voice pitch varies 0.15–0.35 CoV. Synthetic often flatter.
        if 0.12 <= cov <= 0.4:
            score = 82
            verdict = "natural pitch variation"
        elif cov < 0.12:
            score = 40
            verdict = "unusually flat pitch contour"
        else:
            score = 55
            verdict = "erratic pitch — could indicate splicing"
        return self.make_result(
            score=score,
            confidence=65,
            evidence=f"F0 CoV over {voiced.size} voiced frames = {cov:.2f} ({verdict}).",
        )


class SilencePatternDetector(Detector):
    id = "silence_pattern"
    name = "Silence & Breath Artifacts"
    category = "Signal"
    weight = 0.08
    modality = "audio"

    def run(self, payload: AudioPayload) -> CheckResult | None:
        librosa = _load_librosa()
        if librosa is None:
            return None
        y, sr = librosa.load(str(payload.wav_path), sr=16000, mono=True)
        intervals = librosa.effects.split(y, top_db=30)
        if len(intervals) == 0:
            return None
        total = len(y) / sr
        speech = sum((e - s) / sr for s, e in intervals)
        silence_ratio = 1 - (speech / total) if total > 0 else 0
        # Real recordings: ~15-40% silence.
        if 0.10 <= silence_ratio <= 0.5:
            score = 82
            verdict = "natural silence ratio"
        elif silence_ratio < 0.05:
            score = 42
            verdict = "unnaturally little silence — hallmark of TTS"
        else:
            score = 60
            verdict = "high silence ratio"
        return self.make_result(
            score=score,
            confidence=62,
            evidence=f"Silence ratio={silence_ratio:.2%} across {len(intervals)} speech chunks ({verdict}).",
        )


class VoiceCloneHeuristicDetector(Detector):
    """Ensemble heuristic combining MFCC delta variance + bandwidth cutoff.

    NOTE: this is a heuristic — a real production system should slot in an
    AASIST/SSL-based classifier. The interface makes that a one-file change.
    """
    id = "voice_clone_heuristic"
    name = "Voice Clone Heuristic"
    category = "Generative"
    weight = 0.15
    modality = "audio"

    def run(self, payload: AudioPayload) -> CheckResult | None:
        librosa = _load_librosa()
        if librosa is None:
            return None
        y, sr = librosa.load(str(payload.wav_path), sr=16000, mono=True)
        if len(y) < sr:
            return self.make_result(
                score=60, confidence=35,
                evidence=f"Audio too short ({len(y)/sr:.2f}s) for voice-clone heuristic.",
            )
        mfcc = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=20)
        d1 = librosa.feature.delta(mfcc)
        d2 = librosa.feature.delta(mfcc, order=2)
        delta_energy = float(np.mean(np.abs(d1)) + np.mean(np.abs(d2)))

        # Bandwidth: real speech has non-trivial content up to ~7kHz;
        # many TTS models cut off sharply.
        S = np.abs(librosa.stft(y, n_fft=1024))
        freqs = librosa.fft_frequencies(sr=sr, n_fft=1024)
        band_high = float(S[freqs > 6000].mean())
        band_low = float(S[(freqs > 200) & (freqs < 2000)].mean() + 1e-6)
        band_ratio = band_high / band_low

        # Combine — higher delta_energy and band_ratio = more likely real.
        real_score = min(100, 40 + delta_energy * 25 + band_ratio * 200)
        real_score = float(np.clip(real_score, 0, 100))
        if real_score >= 70:
            verdict = "delta energy and high-band content consistent with human speech"
        elif real_score >= 45:
            verdict = "mixed signal — cannot rule out cloning"
        else:
            verdict = "low delta variability and bandwidth — consistent with neural TTS"
        return self.make_result(
            score=real_score,
            confidence=55,
            evidence=(
                f"MFCC Δ+Δ² energy={delta_energy:.3f}, high/low band ratio="
                f"{band_ratio:.3f} → {verdict}. (Heuristic; plug in a real "
                f"anti-spoofing model via the Detector interface for higher recall.)"
            ),
        )
