"""Orchestration: runs the appropriate detectors and hands off to the trust engine."""
from __future__ import annotations

import secrets
import tempfile
import time
from pathlib import Path

import cv2
import numpy as np

from app.config import get_settings
from app.ml.base import AudioPayload, ImagePayload, VideoPayload
from app.ml.registry import get_detectors
from app.models import AnalysisReport, MediaType
from app.trust_engine import build_report
from app.utils.errors import UnsupportedMediaError, ValidationError
from app.utils.ffmpeg import extract_audio_wav, probe_duration, sample_video_frames
from app.utils.logging import logger


def _new_id() -> str:
    return f"an_{secrets.token_hex(4)}"


def _decode_image(data: bytes) -> np.ndarray:
    arr = np.frombuffer(data, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None:
        raise UnsupportedMediaError("Could not decode image bytes")
    return img


def _run_detectors(modality: MediaType, payload) -> list:
    results = []
    for det in get_detectors(modality):
        t0 = time.perf_counter()
        try:
            res = det.run(payload)
        except Exception as exc:
            logger.exception("detector_error detector={} err={}", det.id, exc)
            continue
        dt = int((time.perf_counter() - t0) * 1000)
        if res is None:
            logger.info("detector_skipped detector={} took_ms={}", det.id, dt)
            continue
        logger.info(
            "detector_ok detector={} score={} status={} took_ms={}",
            det.id, res.score, res.status, dt,
        )
        results.append(res)
    return results


def analyze_image(*, file_name: str, mime_type: str, data: bytes) -> AnalysisReport:
    if not data:
        raise ValidationError("Empty upload")
    t0 = time.perf_counter()
    frame = _decode_image(data)
    payload = ImagePayload(frame=frame, mime_type=mime_type)
    checks = _run_detectors("image", payload)
    return build_report(
        file_name=file_name,
        file_type="image",
        file_size=len(data),
        duration=None,
        checks=checks,
        engine=_engine_string("image"),
        processing_ms=int((time.perf_counter() - t0) * 1000),
        report_id=_new_id(),
    )


def analyze_video(*, file_name: str, mime_type: str, data: bytes) -> AnalysisReport:
    if not data:
        raise ValidationError("Empty upload")
    settings = get_settings()
    t0 = time.perf_counter()

    with tempfile.TemporaryDirectory(prefix="truthlens_") as tmpdir:
        vpath = Path(tmpdir) / (file_name or "upload.mp4")
        vpath.write_bytes(data)
        duration = probe_duration(vpath)
        frames = sample_video_frames(
            vpath, settings.video_sample_every_n, settings.video_max_frames,
        )
        if not frames:
            raise UnsupportedMediaError("Could not extract frames from video")

        audio_path = None
        try:
            audio_path = extract_audio_wav(vpath, Path(tmpdir) / "audio.wav")
        except Exception as exc:
            logger.info("video_has_no_audio_or_extract_failed err={}", exc)

        payload = VideoPayload(
            frames=frames,
            fps=len(frames) / max(duration, 1e-3),
            duration=duration,
            audio_wav_path=audio_path,
        )
        video_checks = _run_detectors("video", payload)

        # If we got audio, also run the audio pipeline and merge.
        audio_checks = []
        if audio_path is not None and audio_path.exists() and audio_path.stat().st_size > 1024:
            audio_payload = AudioPayload(wav_path=audio_path, duration=duration)
            # Down-weight audio checks so they don't dominate a video report.
            audio_checks_raw = _run_detectors("audio", audio_payload)
            for c in audio_checks_raw:
                c.weight = round(c.weight * 0.5, 3)
                audio_checks.append(c)

    return build_report(
        file_name=file_name,
        file_type="video",
        file_size=len(data),
        duration=duration or None,
        checks=video_checks + audio_checks,
        engine=_engine_string("video"),
        processing_ms=int((time.perf_counter() - t0) * 1000),
        report_id=_new_id(),
    )


def analyze_audio(*, file_name: str, mime_type: str, data: bytes) -> AnalysisReport:
    if not data:
        raise ValidationError("Empty upload")
    t0 = time.perf_counter()

    with tempfile.TemporaryDirectory(prefix="truthlens_") as tmpdir:
        in_path = Path(tmpdir) / (file_name or "upload.bin")
        in_path.write_bytes(data)
        wav_path = Path(tmpdir) / "audio.wav"
        try:
            extract_audio_wav(in_path, wav_path)
        except UnsupportedMediaError:
            # Some already-WAV uploads work if we just copy.
            wav_path.write_bytes(data)
        duration = probe_duration(wav_path)
        payload = AudioPayload(wav_path=wav_path, duration=duration)
        checks = _run_detectors("audio", payload)

    return build_report(
        file_name=file_name,
        file_type="audio",
        file_size=len(data),
        duration=duration or None,
        checks=checks,
        engine=_engine_string("audio"),
        processing_ms=int((time.perf_counter() - t0) * 1000),
        report_id=_new_id(),
    )


def _engine_string(modality: MediaType) -> str:
    dets = get_detectors(modality)
    return f"truthlens-backend/1.0 · {modality} · {len(dets)} detectors · ensemble"
