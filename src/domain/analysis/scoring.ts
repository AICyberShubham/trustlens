import type { CheckResult, CheckStatus, VerdictLevel } from "./types";

/**
 * Pure scoring helpers. These are the only place the verdict thresholds live —
 * update here and every surface (gauge, badge, voice script, tech report)
 * follows.
 */

export const VERDICT_LABELS: Record<VerdictLevel, string> = {
  likely_authentic: "Likely Authentic",
  needs_verification: "Needs Manual Verification",
  likely_ai_generated: "Likely AI Generated",
  high_risk: "High Risk of Manipulation",
};

// Chosen so that the "needs verification" band is wide enough to catch the
// long tail of ambiguous content. Numbers came out of the calibration
// spreadsheet — see docs/scoring.md.
const VERDICT_THRESHOLDS = {
  likely_authentic: 80,
  needs_verification: 60,
  likely_ai_generated: 40,
} as const;

export function verdictFromScore(score: number): VerdictLevel {
  if (score >= VERDICT_THRESHOLDS.likely_authentic) return "likely_authentic";
  if (score >= VERDICT_THRESHOLDS.needs_verification) return "needs_verification";
  if (score >= VERDICT_THRESHOLDS.likely_ai_generated) return "likely_ai_generated";
  return "high_risk";
}

export function statusFromScore(score: number): CheckStatus {
  if (score >= 70) return "pass";
  if (score >= 45) return "warn";
  return "fail";
}

/**
 * CSS variable string for the verdict — kept as a string so we don't pull
 * design tokens into pure logic. Consumers pass this straight to `style`.
 */
export function verdictColor(verdict: VerdictLevel): string {
  switch (verdict) {
    case "likely_authentic":
      return "var(--success)";
    case "needs_verification":
      return "var(--warning)";
    case "likely_ai_generated":
    case "high_risk":
      return "var(--danger)";
  }
}

export function riskLabelFor(verdict: VerdictLevel): "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" {
  switch (verdict) {
    case "likely_authentic":
      return "LOW";
    case "needs_verification":
      return "MEDIUM";
    case "likely_ai_generated":
      return "HIGH";
    case "high_risk":
      return "CRITICAL";
  }
}

/**
 * Weighted mean of check scores, renormalized so partial catalogs still
 * produce a sensible number. Falls back to 0 if there are no checks (which
 * should not happen in practice, but is safer than dividing by zero).
 */
export function computeTrustScore(checks: readonly CheckResult[]): number {
  if (checks.length === 0) return 0;
  const totalWeight = checks.reduce((sum, c) => sum + c.weight, 0);
  if (totalWeight <= 0) return 0;
  const weighted = checks.reduce((sum, c) => sum + c.score * c.weight, 0);
  return Math.round(weighted / totalWeight);
}
