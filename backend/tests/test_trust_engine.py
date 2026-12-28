"""Trust engine unit tests — pure functions, no I/O."""
from __future__ import annotations

from app.models import CheckResult
from app.trust_engine.engine import (
    build_explanation,
    verdict_from_score,
    weighted_trust_score,
)


def _c(score: float, weight: float = 0.1) -> CheckResult:
    return CheckResult(
        id="x", name="x", category="c", weight=weight,
        score=score, status="pass", evidence="", confidence=80,
    )


def test_verdict_bands():
    assert verdict_from_score(90) == "likely_authentic"
    assert verdict_from_score(70) == "needs_verification"
    assert verdict_from_score(50) == "likely_ai_generated"
    assert verdict_from_score(10) == "high_risk"


def test_weighted_mean():
    checks = [_c(80, 0.2), _c(20, 0.8)]
    # (80*.2 + 20*.8) / 1.0 = 32
    assert abs(weighted_trust_score(checks) - 32.0) < 0.5


def test_explanation_mentions_signals():
    checks = [_c(90, 0.3), _c(20, 0.3)]
    text = build_explanation(checks, verdict_from_score(weighted_trust_score(checks)))
    assert "authenticity" in text.lower() or "manipulation" in text.lower()
