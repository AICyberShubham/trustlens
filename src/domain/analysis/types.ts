/**
 * Core domain types for a media authenticity analysis.
 *
 * Kept framework-free on purpose — imported by both the browser bundle
 * (upload UI, results view) and the server-function layer. Nothing in this
 * file should reach for `window`, `process.env`, or a UI library.
 */

export type MediaType = "image" | "video" | "audio";

export type VerdictLevel =
  | "likely_authentic"
  | "needs_verification"
  | "likely_ai_generated"
  | "high_risk";

export type CheckStatus = "pass" | "warn" | "fail";

/** A single forensic check the ensemble ran, with the model's evidence. */
export interface CheckResult {
  id: string;
  name: string;
  category: string;
  /** Contribution to the overall trust score, in [0,1]. Weights per media type sum to 1. */
  weight: number;
  /** 0–100, higher = more authentic. */
  score: number;
  status: CheckStatus;
  evidence: string;
}

/** Full report persisted to storage and rendered on the results page. */
export interface AnalysisReport {
  id: string;
  fileName: string;
  fileType: MediaType;
  fileSize: number;
  timestamp: string;
  /** Weighted trust score, 0–100. */
  trustScore: number;
  /** Model's self-reported confidence in the assessment, 0–100. */
  confidence: number;
  verdict: VerdictLevel;
  verdictLabel: string;
  summary: string;
  explanation: string;
  checks: CheckResult[];
  recommendations: string[];
  engine: string;
}

/** Specification for a single check the analyzer will ask the model to score. */
export interface CheckSpec {
  id: string;
  name: string;
  category: string;
  weight: number;
  /** Human-authored guidance the model sees inside the prompt. */
  prompt: string;
}
