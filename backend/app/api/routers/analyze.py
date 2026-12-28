from __future__ import annotations

from fastapi import APIRouter, Depends, File, UploadFile

from app.api.deps import read_and_validate_upload, require_api_key
from app.models import AnalysisReport
from app.services.analysis_service import analyze_audio, analyze_image, analyze_video

router = APIRouter(prefix="/analyze", tags=["analyze"], dependencies=[Depends(require_api_key)])


@router.post("/image", response_model=AnalysisReport)
async def analyze_image_endpoint(file: UploadFile = File(...)) -> AnalysisReport:
    name, mime, data = await read_and_validate_upload(file)
    return analyze_image(file_name=name, mime_type=mime, data=data)


@router.post("/video", response_model=AnalysisReport)
async def analyze_video_endpoint(file: UploadFile = File(...)) -> AnalysisReport:
    name, mime, data = await read_and_validate_upload(file)
    return analyze_video(file_name=name, mime_type=mime, data=data)


@router.post("/audio", response_model=AnalysisReport)
async def analyze_audio_endpoint(file: UploadFile = File(...)) -> AnalysisReport:
    name, mime, data = await read_and_validate_upload(file)
    return analyze_audio(file_name=name, mime_type=mime, data=data)
