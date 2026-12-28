"""Per-frame image detectors reused for video + temporal consistency detectors."""
from __future__ import annotations

import numpy as np

from app.ml.base import Detector, VideoPayload
from app.ml.image.hf_deepfake import HFDeepfakeImageDetector, _get_pipeline as _hf_pipe
from app.ml.image.opencv_checks import OpenCVEdgeDetector
from app.models import CheckResult


class VideoFrameDeepfakeDetector(Detector):
    """Runs the HF image classifier on every sampled frame, aggregates."""
    id = "video_frame_deepfake"
    name = "Frame-level Deepfake Probability"
    category = "Generative"
    weight = 0.25
    modality = "video"

    def __init__(self):
        self._delegate = HFDeepfakeImageDetector()

    def warmup(self) -> None:
        _hf_pipe()

    def run(self, payload: VideoPayload) -> CheckResult | None:
        pipe = _hf_pipe()
        if pipe is None or not payload.frames:
            return None
        import cv2
        from PIL import Image
        from app.ml.image.hf_deepfake import _interpret
        per_frame = []
        for f in payload.frames:
            rgb = cv2.cvtColor(f, cv2.COLOR_BGR2RGB)
            try:
                preds = pipe(Image.fromarray(rgb), top_k=5)
                score, _, _ = _interpret(preds)
                per_frame.append(score)
            except Exception:
                continue
        if not per_frame:
            return None
        arr = np.array(per_frame)
        mean = float(arr.mean())
        # Confidence rises with the number of consistent frames.
        conf = min(95.0, 55 + len(per_frame) * 2)
        return self.make_result(
            score=mean,
            confidence=conf,
            evidence=(
                f"Analyzed {len(per_frame)} frames. Per-frame authenticity "
                f"mean={mean:.1f}, min={arr.min():.1f}, max={arr.max():.1f}."
            ),
        )


class TemporalConsistencyDetector(Detector):
    """Optical-flow-free temporal check: frame-to-frame mean-abs-diff distribution.

    Real video has smooth, low-variance inter-frame differences (barring cuts).
    AI-generated / frame-interpolated video often shows either too-smooth or
    pulsing patterns.
    """
    id = "temporal_consistency"
    name = "Temporal Consistency"
    category = "Motion"
    weight = 0.10
    modality = "video"

    def run(self, payload: VideoPayload) -> CheckResult | None:
        import cv2
        if len(payload.frames) < 3:
            return self.make_result(
                score=70, confidence=40,
                evidence="Not enough frames sampled to judge temporal stability.",
            )
        grays = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).astype(np.float32) for f in payload.frames]
        diffs = [float(np.mean(np.abs(grays[i] - grays[i-1]))) for i in range(1, len(grays))]
        arr = np.array(diffs)
        mean = float(arr.mean())
        cov = float(arr.std() / (mean + 1e-6))
        if cov < 0.35:
            score = 82
            verdict = "smooth motion pattern"
        elif cov < 0.8:
            score = 65
            verdict = "moderate frame-diff variance"
        else:
            score = 45
            verdict = "erratic frame-to-frame differences"
        return self.make_result(
            score=score,
            confidence=68,
            evidence=f"Frame-diff mean={mean:.2f}, CoV={cov:.2f} ({verdict}).",
        )


class VideoLightingConsistencyDetector(Detector):
    id = "video_lighting"
    name = "Lighting Consistency"
    category = "Physics"
    weight = 0.06
    modality = "video"

    def run(self, payload: VideoPayload) -> CheckResult | None:
        import cv2
        if not payload.frames:
            return None
        # Track mean luminance drift; abrupt jumps outside scene cuts are suspicious.
        lums = []
        for f in payload.frames:
            lab = cv2.cvtColor(f, cv2.COLOR_BGR2LAB)
            lums.append(float(lab[..., 0].mean()))
        arr = np.array(lums)
        drift = float(arr.std())
        score = 82 if drift < 12 else (60 if drift < 25 else 40)
        return self.make_result(
            score=score,
            confidence=60,
            evidence=f"Luma std across {len(lums)} frames = {drift:.1f}.",
        )


class VideoEdgeAggregateDetector(Detector):
    """Reuse the image edge detector on the middle frame."""
    id = "video_edges"
    name = "Edge Sharpness Consistency"
    category = "Signal"
    weight = 0.05
    modality = "video"

    def __init__(self):
        self._delegate = OpenCVEdgeDetector()

    def run(self, payload: VideoPayload) -> CheckResult | None:
        if not payload.frames:
            return None
        from app.ml.base import ImagePayload
        mid = payload.frames[len(payload.frames) // 2]
        return self._delegate.run(ImagePayload(frame=mid, mime_type="image/jpeg"))
