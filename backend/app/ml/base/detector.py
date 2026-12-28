"""Detector plug-in interface.

Every image/video/audio check subclasses `Detector`. Each detector owns its
own model loading, preprocessing, and scoring — the orchestrator only calls
`.run(payload)` and receives a `CheckResult` (or None if the detector skipped
itself, which is normal for unavailable models).

Keep detectors idempotent and side-effect-free: instances are cached and
shared across requests.
"""
from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any

from app.models import CheckResult, CheckStatus, MediaType


def status_from_score(score: float) -> CheckStatus:
    if score >= 70:
        return "pass"
    if score >= 45:
        return "warn"
    return "fail"


@dataclass
class ImagePayload:
    """Single BGR image (OpenCV convention)."""
    frame: Any  # np.ndarray, avoid importing numpy in this hot module
    mime_type: str


@dataclass
class VideoPayload:
    frames: list  # list[np.ndarray]
    fps: float
    duration: float
    audio_wav_path: Any | None  # Path | None


@dataclass
class AudioPayload:
    wav_path: Any  # Path
    duration: float


class Detector(ABC):
    id: str
    name: str
    category: str
    weight: float
    modality: MediaType

    def __init_subclass__(cls, **kwargs: Any) -> None:
        super().__init_subclass__(**kwargs)
        for attr in ("id", "name", "category", "weight", "modality"):
            if not hasattr(cls, attr):
                raise TypeError(f"{cls.__name__} must define class attribute `{attr}`")

    def warmup(self) -> None:
        """Optional. Preload weights so first request isn't slow."""

    @abstractmethod
    def run(self, payload: Any) -> CheckResult | None:
        """Return a CheckResult or None to skip this check."""

    # Small helper so subclasses don't reimplement the same shape.
    def make_result(
        self,
        *,
        score: float,
        evidence: str,
        confidence: float = 75,
        status: CheckStatus | None = None,
    ) -> CheckResult:
        s = max(0.0, min(100.0, float(score)))
        return CheckResult(
            id=self.id,
            name=self.name,
            category=self.category,
            weight=self.weight,
            score=s,
            status=status or status_from_score(s),
            evidence=evidence[:400],
            confidence=max(0.0, min(100.0, float(confidence))),
        )
