import type { AnalysisReport } from "@/domain/analysis";

/**
 * Builds the natural-language script the TTS engine reads for a report.
 *
 * Kept as a pure function so we can snapshot-test the exact phrasing —
 * hallucinated tone is the fastest way to make a "cybersecurity analyst"
 * voice sound like a chatbot.
 */
export function buildVoiceScript(report: AnalysisReport): string {
  const risk = riskPreface(report);
  const weakest = [...report.checks].sort((a, b) => a.score - b.score).slice(0, 2);
  const weakLine = weakest.length
    ? weakest.map((c) => `${c.name} scored ${c.score} out of 100`).join(", and ")
    : "no weak signals stood out";

  return `Analysis completed. ${risk} The overall trust score is ${report.trustScore} out of 100 with ${report.confidence} percent model confidence. ${report.explanation} Key weakest signals: ${weakLine}.`;
}

function riskPreface(report: AnalysisReport): string {
  switch (report.verdict) {
    case "likely_authentic":
      return "This media appears likely authentic.";
    case "needs_verification":
      return "This media shows mixed signals and should be manually verified before sharing.";
    case "likely_ai_generated":
      return "This media appears likely AI generated. Treat it with caution.";
    case "high_risk":
      return "This media shows a high risk of manipulation. Do not share without independent verification.";
  }
}
