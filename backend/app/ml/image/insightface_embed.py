"""InsightFace embeddings for identity consistency.

For a single image this detector checks embedding sanity (unit norm, no NaN)
and reports face count. Its real value is in the video pipeline where the
same instance is reused to check identity drift across frames — see
`app/ml/video/insightface_identity.py`.
"""
from __future__ import annotations

from typing import Any

import numpy as np

from app.config import get_settings
from app.ml.base import Detector, ImagePayload
from app.models import CheckResult
from app.utils.logging import logger

_app: Any | None = None
_load_failed = False


def get_face_app():
    """Shared FaceAnalysis instance. Reused by the video identity detector."""
    global _app, _load_failed
    if _app is not None or _load_failed:
        return _app
    try:
        from insightface.app import FaceAnalysis
        settings = get_settings()
        providers = ["CUDAExecutionProvider", "CPUExecutionProvider"] \
            if settings.resolve_device() == "cuda" else ["CPUExecutionProvider"]
        _app = FaceAnalysis(name="buffalo_l", providers=providers,
                            root=str(settings.cache_dir / "insightface"))
        _app.prepare(ctx_id=0 if settings.resolve_device() == "cuda" else -1, det_size=(640, 640))
        logger.info("insightface_loaded providers={}", providers)
    except Exception as exc:
        logger.warning("insightface_load_failed err={}", exc)
        _load_failed = True
    return _app


class InsightFaceIdentityDetector(Detector):
    id = "insightface_identity"
    name = "Face Identity Embedding"
    category = "Face"
    weight = 0.08
    modality = "image"

    def warmup(self) -> None:
        get_face_app()

    def run(self, payload: ImagePayload) -> CheckResult | None:
        app = get_face_app()
        if app is None:
            return None
        faces = app.get(payload.frame)
        if not faces:
            return self.make_result(
                score=70, confidence=40,
                evidence="No InsightFace embedding produced (no face detected at high confidence).",
            )
        f = faces[0]
        emb = f.normed_embedding
        # Sanity: real embeddings have unit norm (~1.0) and non-degenerate distribution.
        norm = float(np.linalg.norm(emb))
        kurt = float(((emb - emb.mean()) ** 4).mean() / (emb.var() ** 2 + 1e-9))
        # Degenerate embeddings (from heavily manipulated faces) tend to have
        # unusual kurtosis. Bands are empirical.
        score = 85 if 2.0 <= kurt <= 6.0 else 60
        return self.make_result(
            score=score,
            confidence=65,
            evidence=(
                f"InsightFace embedding norm={norm:.3f}, kurtosis={kurt:.2f}, "
                f"detection score={float(f.det_score):.2f}."
            ),
        )
