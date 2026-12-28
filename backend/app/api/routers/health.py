from __future__ import annotations

from fastapi import APIRouter

from app.config import get_settings
from app.ml.registry import AUDIO_DETECTORS, IMAGE_DETECTORS, VIDEO_DETECTORS

router = APIRouter(tags=["meta"])


@router.get("/health")
def health() -> dict:
    settings = get_settings()
    return {
        "status": "ok",
        "device": settings.resolve_device(),
        "whisper_model": settings.whisper_model,
        "hf_image_model": settings.hf_image_model,
    }


@router.get("/detectors")
def list_detectors() -> dict:
    def dump(dets):
        return [
            {"id": d.id, "name": d.name, "category": d.category, "weight": d.weight}
            for d in dets
        ]
    return {
        "image": dump(IMAGE_DETECTORS),
        "video": dump(VIDEO_DETECTORS),
        "audio": dump(AUDIO_DETECTORS),
    }
