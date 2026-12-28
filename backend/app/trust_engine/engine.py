"""Weighted ensemble → verdict + explainable summary.

The scoring rules live here alone so the frontend, API responses, and the
voice assistant script are all consistent.
"""
from __future__ import annotations

from datetime import datetime, timezone

from app.models import AnalysisReport, CheckResult, MediaType, VerdictLevel

VERDICT_LABELS: dict[VerdictLevel, str] = {
    "likely_authentic": "Likely Authentic",
    "needs_verification": "Needs Manual Verification",
    "likely_ai_generated": "Likely AI Generated",
    "high_risk": "High Risk of Manipulation",
}

_THRESHOLDS = {
    "likely_authentic": 78,
    "needs_verification": 58,
    "likely_ai_generated": 38,
}


def verdict_from_score(score: float) -> VerdictLevel:
    if score >= _THRESHOLDS["likely_authentic"]:
        return "likely_authentic"
    if score >= _THRESHOLDS["needs_verification"]:
        return "needs_verification"
    if score >= _THRESHOLDS["likely_ai_generated"]:
        return "likely_ai_generated"
    return "high_risk"


def weighted_trust_score(checks: list[CheckResult]) -> float:
    active = [c for c in checks if c.status != "skipped"]
    if not active:
        return 0.0
    total_w = sum(c.weight for c in active) or 1.0
    return round(sum(c.score * c.weight for c in active) / total_w, 1)


def overall_confidence(checks: list[CheckResult]) -> float:
    if not checks:
        return 0.0
    return round(sum(c.confidence for c in checks) / len(checks), 1)


def build_explanation(checks: list[CheckResult], verdict: VerdictLevel) -> str:
    """Human-readable synthesis of the strongest signals."""
    if not checks:
        return "No detectors produced a result; verdict is inconclusive."
    ranked = sorted(checks, key=lambda c: c.weight, reverse=True)
    strong_authentic = [c for c in ranked if c.score >= 75][:2]
    strong_suspicious = [c for c in ranked if c.score < 50][:2]
    parts: list[str] = []

    if strong_authentic:
        joined = "; ".join(f"{c.name} ({c.score:.0f}/100)" for c in strong_authentic)
        parts.append(f"Signals supporting authenticity: {joined}.")
    if strong_suspicious:
        joined = "; ".join(f"{c.name} ({c.score:.0f}/100)" for c in strong_suspicious)
        parts.append(f"Signals of manipulation: {joined}.")

    if verdict == "likely_authentic":
        parts.append("Overall the evidence is consistent with genuine capture.")
    elif verdict == "needs_verification":
        parts.append("Signals are mixed — recommend manual review before publishing.")
    elif verdict == "likely_ai_generated":
        parts.append("Multiple detectors point to AI generation or heavy editing.")
    else:
        parts.append("Strong indicators of manipulation — treat as untrusted.")
    return " ".join(parts)


def build_recommendations(verdict: VerdictLevel) -> list[str]:
    if verdict == "likely_authentic":
        return [
            "Cross-reference with the original source when possible.",
            "Re-run analysis if the file was re-encoded.",
        ]
    if verdict == "needs_verification":
        return [
            "Manually inspect the flagged frames or audio segments.",
            "Request the original, unedited source from the uploader.",
            "Run a reverse image / audio search for prior appearances.",
        ]
    return [
        "Do not publish or forward this media without further verification.",
        "Preserve the file and metadata for later provenance analysis.",
        "Report to the appropriate content-integrity channel.",
    ]


def summarize(verdict: VerdictLevel, score: float) -> str:
    return f"{VERDICT_LABELS[verdict]} — trust score {score:.0f}/100."


def build_report(
    *,
    file_name: str,
    file_type: MediaType,
    file_size: int,
    duration: float | None,
    checks: list[CheckResult],
    engine: str,
    processing_ms: int,
    report_id: str,
) -> AnalysisReport:
    score = weighted_trust_score(checks)
    verdict = verdict_from_score(score)
    return AnalysisReport(
        id=report_id,
        file_name=file_name,
        file_type=file_type,
        file_size=file_size,
        duration_seconds=duration,
        timestamp=datetime.now(timezone.utc).isoformat(),
        trust_score=score,
        confidence=overall_confidence(checks),
        verdict=verdict,
        verdict_label=VERDICT_LABELS[verdict],
        summary=summarize(verdict, score),
        explanation=build_explanation(checks, verdict),
        checks=checks,
        recommendations=build_recommendations(verdict),
        engine=engine,
        processing_ms=processing_ms,
    )
