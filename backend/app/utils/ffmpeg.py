"""FFmpeg wrappers. Uses ffmpeg-python when we need a graph, subprocess when we don't."""
from __future__ import annotations

import subprocess
from pathlib import Path

import cv2
import numpy as np

from app.utils.errors import UnsupportedMediaError
from app.utils.logging import logger


def probe_duration(path: Path) -> float:
    """Return media duration in seconds. 0.0 if ffprobe fails."""
    try:
        out = subprocess.check_output(
            [
                "ffprobe", "-v", "error", "-show_entries", "format=duration",
                "-of", "default=nokey=1:noprint_wrappers=1", str(path),
            ],
            stderr=subprocess.STDOUT,
            timeout=15,
        )
        return float(out.decode().strip())
    except Exception as exc:  # ffprobe missing / unreadable file
        logger.warning("ffprobe_failed path={} err={}", path, exc)
        return 0.0


def extract_audio_wav(video_path: Path, out_path: Path, sample_rate: int = 16_000) -> Path:
    """Extract mono 16k PCM WAV suitable for Whisper. Returns out_path or raises."""
    try:
        subprocess.check_output(
            [
                "ffmpeg", "-y", "-i", str(video_path),
                "-vn", "-ac", "1", "-ar", str(sample_rate),
                "-f", "wav", str(out_path),
            ],
            stderr=subprocess.STDOUT,
            timeout=120,
        )
        return out_path
    except subprocess.CalledProcessError as exc:
        raise UnsupportedMediaError(f"ffmpeg audio extraction failed: {exc.output[:200]!r}") from exc


def sample_video_frames(video_path: Path, every_n: int, max_frames: int) -> list[np.ndarray]:
    """Return a list of BGR frames sampled every Nth frame, capped at max_frames.

    OpenCV handles most containers ffmpeg supports. Falls back to raw ffmpeg
    piping if OpenCV can't open the file (some webm variants).
    """
    frames: list[np.ndarray] = []
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        cap.release()
        return _ffmpeg_frame_pipe(video_path, every_n, max_frames)

    idx = 0
    try:
        while len(frames) < max_frames:
            ok, frame = cap.read()
            if not ok:
                break
            if idx % max(every_n, 1) == 0:
                frames.append(frame)
            idx += 1
    finally:
        cap.release()

    if not frames:
        # File opened but had zero readable frames — try ffmpeg fallback.
        return _ffmpeg_frame_pipe(video_path, every_n, max_frames)
    return frames


def _ffmpeg_frame_pipe(video_path: Path, every_n: int, max_frames: int) -> list[np.ndarray]:
    """Fallback: decode with ffmpeg and pipe RGB24 frames."""
    try:
        proc = subprocess.Popen(
            [
                "ffmpeg", "-i", str(video_path),
                "-vf", f"select=not(mod(n\\,{max(every_n,1)}))",
                "-vsync", "vfr", "-pix_fmt", "bgr24", "-f", "image2pipe",
                "-vcodec", "rawvideo", "-",
            ],
            stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
        )
        # We don't know W/H upfront without ffprobe; probe it.
        w, h = _probe_wh(video_path)
        if not (w and h):
            proc.kill()
            raise UnsupportedMediaError("Could not read video dimensions")
        frame_size = w * h * 3
        frames: list[np.ndarray] = []
        while len(frames) < max_frames:
            buf = proc.stdout.read(frame_size) if proc.stdout else b""
            if not buf or len(buf) < frame_size:
                break
            frame = np.frombuffer(buf, dtype=np.uint8).reshape((h, w, 3))
            frames.append(frame)
        proc.terminate()
        return frames
    except Exception as exc:
        raise UnsupportedMediaError(f"ffmpeg frame pipe failed: {exc}") from exc


def _probe_wh(path: Path) -> tuple[int, int]:
    try:
        out = subprocess.check_output(
            [
                "ffprobe", "-v", "error", "-select_streams", "v:0",
                "-show_entries", "stream=width,height",
                "-of", "csv=s=x:p=0", str(path),
            ],
            timeout=15,
        ).decode().strip()
        w, h = out.split("x")
        return int(w), int(h)
    except Exception:
        return 0, 0
