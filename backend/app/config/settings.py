"""Environment-driven settings. Read once at startup, injected via `get_settings`."""
from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="TRUTHLENS_",
        env_file=".env",
        case_sensitive=False,
        extra="ignore",
    )

    # --- HTTP ---
    allowed_origins: str = "*"
    api_key: str | None = None
    max_upload_mb: int = 100

    # --- Video ---
    video_sample_every_n: int = 15
    video_max_frames: int = 24

    # --- Audio ---
    whisper_model: str = "base"

    # --- Image ---
    hf_image_model: str = "prithivMLmods/Deep-Fake-Detector-Model"
    hf_token: str | None = None

    # --- Runtime ---
    device: Literal["auto", "cpu", "cuda"] = "auto"
    cache_dir: Path = Field(default_factory=lambda: Path.home() / ".cache" / "truthlens")
    enabled_detectors: str = ""  # comma-separated; empty = all
    log_level: str = "INFO"

    @property
    def cors_origins(self) -> list[str]:
        raw = [o.strip() for o in self.allowed_origins.split(",") if o.strip()]
        return raw or ["*"]

    @property
    def enabled_detector_ids(self) -> set[str] | None:
        ids = {d.strip() for d in self.enabled_detectors.split(",") if d.strip()}
        return ids or None

    def resolve_device(self) -> str:
        if self.device != "auto":
            return self.device
        try:
            import torch
            return "cuda" if torch.cuda.is_available() else "cpu"
        except Exception:
            return "cpu"


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    settings = Settings()
    settings.cache_dir.mkdir(parents=True, exist_ok=True)
    return settings
