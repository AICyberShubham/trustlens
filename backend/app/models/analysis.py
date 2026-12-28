from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

MediaType = Literal["image", "video", "audio"]
VerdictLevel = Literal[
    "likely_authentic", "needs_verification", "likely_ai_generated", "high_risk"
]
CheckStatus = Literal["pass", "warn", "fail", "skipped"]


class CheckResult(BaseModel):
    id: str
    name: str
    category: str
    weight: float = Field(ge=0, le=1)
    score: float = Field(ge=0, le=100, description="Authenticity score, higher = more real")
    status: CheckStatus
    evidence: str
    confidence: float = Field(default=70, ge=0, le=100)


class AnalysisReport(BaseModel):
    id: str
    file_name: str
    file_type: MediaType
    file_size: int
    duration_seconds: float | None = None
    timestamp: str
    trust_score: float = Field(ge=0, le=100)
    confidence: float = Field(ge=0, le=100)
    verdict: VerdictLevel
    verdict_label: str
    summary: str
    explanation: str
    checks: list[CheckResult]
    recommendations: list[str]
    engine: str
    processing_ms: int
