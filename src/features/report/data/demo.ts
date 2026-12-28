import type { AnalysisReport } from "@/domain/analysis";

/**
 * Static demo fixtures used when the user hasn't run their own analysis yet.
 * Curated to look plausible on the dashboard; not used in production paths.
 */
export const DEMO_REPORTS: AnalysisReport[] = [
  {
    id: "an_demo01",
    fileName: "press_conference_2026.mp4",
    fileType: "video",
    fileSize: 12_400_000,
    timestamp: "2026-06-30T14:22:00Z",
    trustScore: 88,
    confidence: 91,
    verdict: "likely_authentic",
    verdictLabel: "Likely Authentic",
    summary: "Signals consistent with an unaltered broadcast capture.",
    explanation:
      "Facial landmarks track smoothly with no visible warping or jaw-line blending. Compression artifacts appear uniform and the audio's spectral envelope shows natural formant transitions. No indicators of face-swap or neural vocoder synthesis were observed.",
    checks: [
      {
        id: "face_swap",
        name: "Face Swap Detection",
        category: "Face",
        weight: 0.15,
        score: 92,
        status: "pass",
        evidence: "No blending seams around jawline.",
      },
      {
        id: "lip_sync",
        name: "Lip Sync Consistency",
        category: "AV Sync",
        weight: 0.12,
        score: 89,
        status: "pass",
        evidence: "Mouth shapes match phonemes.",
      },
      {
        id: "ai_generation",
        name: "AI Video Generation",
        category: "Generative",
        weight: 0.12,
        score: 90,
        status: "pass",
        evidence: "No Sora/Veo signature.",
      },
    ],
    recommendations: ["Safe to share with attribution.", "Preserve original for archive."],
    engine: "truthlens-v2.0 · gemini-2.5-flash",
  },
];
