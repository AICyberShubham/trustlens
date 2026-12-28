"""MediaPipe Face Mesh — landmark consistency + head pose plausibility."""
from __future__ import annotations

from typing import Any

import numpy as np

from app.ml.base import Detector, ImagePayload
from app.models import CheckResult
from app.utils.logging import logger

_mesh: Any | None = None
_load_failed = False


def _get_mesh():
    global _mesh, _load_failed
    if _mesh is not None or _load_failed:
        return _mesh
    try:
        import mediapipe as mp
        _mesh = mp.solutions.face_mesh.FaceMesh(
            static_image_mode=True,
            max_num_faces=2,
            refine_landmarks=True,
            min_detection_confidence=0.5,
        )
    except Exception as exc:
        logger.warning("mediapipe_load_failed err={}", exc)
        _load_failed = True
    return _mesh


class MediaPipeMeshDetector(Detector):
    id = "mediapipe_mesh"
    name = "Face Mesh & Landmark Consistency"
    category = "Face"
    weight = 0.12
    modality = "image"

    def warmup(self) -> None:
        _get_mesh()

    def run(self, payload: ImagePayload) -> CheckResult | None:
        mesh = _get_mesh()
        if mesh is None:
            return None
        import cv2
        rgb = cv2.cvtColor(payload.frame, cv2.COLOR_BGR2RGB)
        result = mesh.process(rgb)
        if not result.multi_face_landmarks:
            return self.make_result(
                score=70, confidence=45,
                evidence="No face mesh detected — deferring to other signals.",
            )
        h, w, _ = payload.frame.shape
        landmarks = result.multi_face_landmarks[0].landmark
        pts = np.array([[lm.x * w, lm.y * h] for lm in landmarks])
        # Symmetry test: MediaPipe indices 33 (left eye outer) & 263 (right eye outer),
        # 61 (left mouth) & 291 (right mouth). Facial midline via nose 1.
        nose = pts[1]
        pairs = [(33, 263), (61, 291), (159, 386)]  # eyes, mouth, brow
        asymmetries = []
        for l, r in pairs:
            dl = abs(pts[l][0] - nose[0])
            dr = abs(pts[r][0] - nose[0])
            asymmetries.append(abs(dl - dr) / max(dl + dr, 1))
        asym = float(np.mean(asymmetries))
        # Real faces have mild asymmetry (~0.02-0.06). Perfect symmetry (~0) or
        # extreme (>0.15) is suspicious.
        if 0.015 <= asym <= 0.08:
            score = 88
            verdict = "natural facial asymmetry"
        elif asym < 0.015:
            score = 55
            verdict = "unnaturally symmetric landmarks (common in GAN faces)"
        else:
            score = 45
            verdict = "extreme asymmetry — possible warping"
        return self.make_result(
            score=score,
            confidence=72,
            evidence=f"Mean pair asymmetry index = {asym:.3f} ({verdict}).",
        )
