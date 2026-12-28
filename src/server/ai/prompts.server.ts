/**
 * Prompt construction for the analysis model.
 *
 * Kept as a pure function so we can unit-test it (and so prompt review in PR
 * doesn't require reading through the transport layer).
 */

import type { CheckSpec, MediaType } from "@/domain/analysis";
import { getChecksFor } from "@/domain/analysis";

function mediaNoteFor(mediaType: MediaType): string {
  switch (mediaType) {
    case "video":
      return "You are analyzing a REPRESENTATIVE STILL FRAME extracted from a video. Judge video-level phenomena (temporal, lip-sync, motion, blink frequency) from what a single frame + your world knowledge can reveal — never fabricate motion you cannot see. Where you can't observe a temporal signal, return a neutral mid score (55-70) and say so in the evidence.";
    case "audio":
      return "You are analyzing an AUDIO clip. Ignore any visual checks.";
    case "image":
      return "You are analyzing a still IMAGE.";
  }
}

function formatCheckList(checks: readonly CheckSpec[]): string {
  return checks.map((c, i) => `${i + 1}. ${c.id} — ${c.name}: ${c.prompt}`).join("\n");
}

export function buildAnalysisPrompt(mediaType: MediaType): string {
  const checks = getChecksFor(mediaType);
  return `You are TruthLens, an explainable AI forensic analyst for detecting deepfakes, AI-generated media, and manipulated content. You are NOT allowed to give random scores. Base every score on concrete visual/audio evidence you can observe, or explicitly mark as "insufficient signal" and score around 55-65.

${mediaNoteFor(mediaType)}

For EACH of the following checks, return an integer score from 0 to 100 where higher = MORE AUTHENTIC / less suspicious, plus one short sentence of concrete evidence (max 140 chars). Do not repeat generic phrases; cite what you actually see/hear.

Checks:
${formatCheckList(checks)}

Then produce:
- confidence (0-100): how confident YOU are in this overall assessment given the signal quality
- explanation: 2-4 sentences, human, explaining WHY the media got this verdict. Cite specific observed signals. Never say "real" or "fake" flatly; use language like "appears authentic", "shows indicators of", "suggests synthetic".
- summary: one line, max 90 chars
- recommendations: array of 2-3 concrete next-step recommendations for the viewer

Return ONLY strict JSON matching this schema (no markdown, no commentary):
{
  "checks": [ { "id": "<id from list>", "score": <0-100 int>, "evidence": "<short>" }, ... ],
  "confidence": <0-100 int>,
  "explanation": "<2-4 sentences>",
  "summary": "<one line>",
  "recommendations": ["<r1>", "<r2>"]
}`;
}
