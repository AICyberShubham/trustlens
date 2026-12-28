"""Hugging Face image-classification deepfake detector.

Default model: `prithivMLmods/Deep-Fake-Detector-Model` (SigLIP-based, free,
CPU-friendly). Override via `TRUTHLENS_HF_IMAGE_MODEL`.

Loads lazily. If load fails (no network, gated model, no torch), the detector
returns None and the orchestrator skips it.
"""
from __future__ import annotations

from typing import Any

import numpy as np

from app.config import get_settings
from app.ml.base import Detector, ImagePayload
from app.models import CheckResult
from app.utils.logging import logger

_pipeline: Any | None = None
_load_failed = False


def _get_pipeline():
    global _pipeline, _load_failed
    if _pipeline is not None or _load_failed:
        return _pipeline
    settings = get_settings()
    try:
        from transformers import pipeline
        _pipeline = pipeline(
            "image-classification",
            model=settings.hf_image_model,
            device=0 if settings.resolve_device() == "cuda" else -1,
            token=settings.hf_token,
        )
        logger.info("hf_image_model_loaded model={}", settings.hf_image_model)
    except Exception as exc:
        logger.warning("hf_image_load_failed err={}", exc)
        _load_failed = True
    return _pipeline


def _interpret(preds: list[dict]) -> tuple[float, str, float]:
    """Return (authenticity_score_0_100, top_label, confidence_0_100)."""
    # Normalize label spelling across common HF deepfake models.
    real_synonyms = {"real", "authentic", "human", "genuine", "not_fake", "no_fake"}
    fake_synonyms = {"fake", "ai", "gan", "deepfake", "synthetic", "generated"}
    real_score = 0.0
    fake_score = 0.0
    for p in preds:
        label = str(p["label"]).lower().replace("-", "_").strip()
        score = float(p["score"])
        if any(k in label for k in real_synonyms):
            real_score = max(real_score, score)
        elif any(k in label for k in fake_synonyms):
            fake_score = max(fake_score, score)
    total = real_score + fake_score
    if total <= 0:
        # Unknown labels — return neutral.
        top = max(preds, key=lambda p: p["score"])
        return 60.0, str(top["label"]), 40.0
    authenticity = real_score / total
    top = max(preds, key=lambda p: p["score"])
    return round(authenticity * 100, 1), str(top["label"]), round(max(real_score, fake_score) * 100, 1)


class HFDeepfakeImageDetector(Detector):
    id = "hf_image_deepfake"
    name = "AI-Generated Image Probability"
    category = "Generative"
    weight = 0.25
    modality = "image"

    def warmup(self) -> None:
        _get_pipeline()

    def run(self, payload: ImagePayload) -> CheckResult | None:
        pipe = _get_pipeline()
        if pipe is None:
            return None
        import cv2
        from PIL import Image
        rgb = cv2.cvtColor(payload.frame, cv2.COLOR_BGR2RGB)
        img = Image.fromarray(rgb)
        try:
            preds = pipe(img, top_k=5)
        except Exception as exc:
            logger.warning("hf_image_infer_failed err={}", exc)
            return None
        score, top_label, conf = _interpret(preds)
        return self.make_result(
            score=score,
            confidence=conf,
            evidence=(
                f"HF classifier `{get_settings().hf_image_model}` top prediction "
                f"= `{top_label}`. Authenticity probability = {score:.1f}/100."
            ),
        )
