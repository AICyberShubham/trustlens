"""Whisper-based transcription. Provides a signal only via naturalness of
timing/pauses; the transcription itself is included in evidence for humans.
"""
from __future__ import annotations

from typing import Any

from app.config import get_settings
from app.ml.base import AudioPayload, Detector
from app.models import CheckResult
from app.utils.logging import logger

_whisper: Any | None = None
_load_failed = False


def _load_whisper():
    global _whisper, _load_failed
    if _whisper is not None or _load_failed:
        return _whisper
    try:
        import whisper
        settings = get_settings()
        _whisper = whisper.load_model(
            settings.whisper_model,
            device=settings.resolve_device(),
            download_root=str(settings.cache_dir / "whisper"),
        )
        logger.info("whisper_loaded model={}", settings.whisper_model)
    except Exception as exc:
        logger.warning("whisper_load_failed err={}", exc)
        _load_failed = True
    return _whisper


class WhisperTranscriptionDetector(Detector):
    id = "whisper_transcription"
    name = "Speech Transcription & Rhythm"
    category = "Prosody"
    weight = 0.10
    modality = "audio"

    def warmup(self) -> None:
        _load_whisper()

    def run(self, payload: AudioPayload) -> CheckResult | None:
        model = _load_whisper()
        if model is None:
            return None
        try:
            result = model.transcribe(str(payload.wav_path), language=None, verbose=False)
        except Exception as exc:
            logger.warning("whisper_infer_failed err={}", exc)
            return None
        segments = result.get("segments", [])
        text = (result.get("text") or "").strip()
        if not segments:
            return self.make_result(
                score=65, confidence=40,
                evidence=f"No speech segments transcribed. Text: {text[:80]!r}",
            )
        # Natural speech has variable segment durations and gaps.
        durs = [float(s["end"] - s["start"]) for s in segments if s.get("end") and s.get("start") is not None]
        gaps = [
            float(segments[i]["start"] - segments[i-1]["end"])
            for i in range(1, len(segments))
        ]
        import numpy as np
        d = np.array(durs) if durs else np.array([0.0])
        g = np.array(gaps) if gaps else np.array([0.0])
        dur_cov = float(d.std() / (d.mean() + 1e-6))
        gap_mean = float(g.mean())
        # Real speech: dur_cov > 0.3 typically, some gaps present.
        if dur_cov > 0.3 and gap_mean > 0.05:
            score = 82
            verdict = "natural speech rhythm"
        elif dur_cov > 0.15:
            score = 62
            verdict = "somewhat regular rhythm"
        else:
            score = 40
            verdict = "very uniform segment lengths — TTS-like pattern"
        preview = text[:120] + ("..." if len(text) > 120 else "")
        return self.make_result(
            score=score,
            confidence=70,
            evidence=(
                f"Whisper transcribed {len(segments)} segments. Duration CoV="
                f"{dur_cov:.2f}, mean gap={gap_mean:.2f}s ({verdict}). "
                f"Transcript: {preview!r}"
            ),
        )
