"""FastAPI app factory."""
from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routers import analyze, health
from app.config import get_settings
from app.utils.errors import TruthLensError
from app.utils.logging import configure_logging, logger


@asynccontextmanager
async def lifespan(app: FastAPI):
    configure_logging()
    settings = get_settings()
    logger.info(
        "starting device={} whisper={} hf_image={}",
        settings.resolve_device(), settings.whisper_model, settings.hf_image_model,
    )
    # Warmups happen lazily on the first request per-detector — we don't block
    # startup on 500MB model downloads. Set TRUTHLENS_WARMUP=1 in a cron/init
    # script if you prefer eager loading.
    yield
    logger.info("shutting_down")


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="TruthLens Detection API",
        version="1.0.0",
        description="Real AI-powered deepfake / synthetic-media detection service.",
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_methods=["GET", "POST"],
        allow_headers=["*"],
        allow_credentials=False,
    )

    @app.exception_handler(TruthLensError)
    async def handle_app_error(_req: Request, exc: TruthLensError):
        return JSONResponse(
            status_code=exc.status_code,
            content={"error": {"code": exc.code, "message": exc.message}},
        )

    app.include_router(health.router)
    app.include_router(analyze.router)
    return app


app = create_app()
