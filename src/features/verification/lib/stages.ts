import type { MediaType } from "@/domain/analysis";

/**
 * User-facing stage labels shown in the scan progress panel.
 *
 * These are cosmetic — the real work is a single server round-trip. We show
 * multiple stages because it maps to how users think about "what the AI is
 * doing", and it gives us somewhere to put the shimmer.
 *
 * If you rename a stage, keep the count the same or update the hook that
 * expects at least two entries per media type.
 */
export const STAGES_BY_MEDIA_TYPE: Record<MediaType, readonly string[]> = {
  image: [
    "Extracting pixels & metadata",
    "Running face landmark analysis",
    "Scanning for GAN / diffusion artifacts",
    "Compression & ELA analysis",
    "Lighting, shadow & reflection physics",
    "Copy-move forgery scan",
    "Weighted trust ensemble",
    "Generating explainable verdict",
  ],
  video: [
    "Extracting representative frame",
    "Face-swap & landmark analysis",
    "Temporal & motion coherence",
    "Blink & lip-sync inference",
    "Background & lighting consistency",
    "AI video-model fingerprint scan",
    "Weighted trust ensemble",
    "Generating explainable verdict",
  ],
  audio: [
    "Decoding waveform",
    "Spectrogram & frequency analysis",
    "Pitch & prosody scoring",
    "Silence & breath naturalness",
    "Neural vocoder fingerprint scan",
    "Voice-clone detector",
    "Weighted trust ensemble",
    "Generating explainable verdict",
  ],
};
