"""Plug-in registry.

To add a detector: import it here and add it to the modality list. That's it.
The API layer and the frontend adapt automatically.
"""
from __future__ import annotations

from app.config import get_settings
from app.ml.audio.librosa_checks import (
    PitchContourDetector,
    SilencePatternDetector,
    SpectrogramDetector,
    VoiceCloneHeuristicDetector,
)
from app.ml.audio.whisper_transcribe import WhisperTranscriptionDetector
from app.ml.base import Detector
from app.ml.image.hf_deepfake import HFDeepfakeImageDetector
from app.ml.image.insightface_embed import InsightFaceIdentityDetector
from app.ml.image.mediapipe_mesh import MediaPipeMeshDetector
from app.ml.image.opencv_checks import (
    OpenCVCompressionDetector,
    OpenCVEdgeDetector,
    OpenCVFaceDetector,
    OpenCVNoiseDetector,
)
from app.ml.video.frame_checks import (
    TemporalConsistencyDetector,
    VideoEdgeAggregateDetector,
    VideoFrameDeepfakeDetector,
    VideoLightingConsistencyDetector,
)
from app.ml.video.insightface_identity import (
    BlinkDetector,
    InsightFaceVideoIdentityDetector,
)
from app.models import MediaType

IMAGE_DETECTORS: list[Detector] = [
    OpenCVFaceDetector(),
    MediaPipeMeshDetector(),
    OpenCVNoiseDetector(),
    OpenCVCompressionDetector(),
    OpenCVEdgeDetector(),
    InsightFaceIdentityDetector(),
    HFDeepfakeImageDetector(),
]

VIDEO_DETECTORS: list[Detector] = [
    VideoFrameDeepfakeDetector(),
    InsightFaceVideoIdentityDetector(),
    TemporalConsistencyDetector(),
    BlinkDetector(),
    VideoLightingConsistencyDetector(),
    VideoEdgeAggregateDetector(),
]

AUDIO_DETECTORS: list[Detector] = [
    WhisperTranscriptionDetector(),
    SpectrogramDetector(),
    PitchContourDetector(),
    SilencePatternDetector(),
    VoiceCloneHeuristicDetector(),
]


def get_detectors(modality: MediaType) -> list[Detector]:
    table = {
        "image": IMAGE_DETECTORS,
        "video": VIDEO_DETECTORS,
        "audio": AUDIO_DETECTORS,
    }
    all_dets = table[modality]
    enabled = get_settings().enabled_detector_ids
    if enabled is None:
        return all_dets
    return [d for d in all_dets if d.id in enabled]


def warmup_all() -> None:
    """Best-effort preload — never raises."""
    from app.utils.logging import logger
    for det in IMAGE_DETECTORS + VIDEO_DETECTORS + AUDIO_DETECTORS:
        try:
            det.warmup()
        except Exception as exc:
            logger.warning("warmup_failed detector={} err={}", det.id, exc)
