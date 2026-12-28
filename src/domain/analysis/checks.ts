import type { CheckSpec, MediaType } from "./types";

/**
 * The check catalogs the analyzer runs per media type.
 *
 * Weights are calibrated by hand — we lean heavier on generative-model
 * detection (GAN/diffusion, voice-clone) because those are the failures with
 * the highest social cost when we get them wrong. Weights per catalog sum to
 * ~1.0 but the scoring helper renormalizes, so a drifting sum here is safe.
 *
 * TODO: revisit weights once we have a labelled eval set — right now
 * they're informed guesses backed by the postmortems in `docs/scoring.md`.
 */

export const IMAGE_CHECKS: CheckSpec[] = [
  {
    id: "metadata_exif",
    name: "Metadata & EXIF",
    category: "Provenance",
    weight: 0.05,
    prompt:
      "Presence and coherence of camera metadata cues (device fingerprint, natural capture look). Stripped metadata alone is not proof of tampering.",
  },
  {
    id: "face_landmarks",
    name: "Face Landmarks Consistency",
    category: "Face",
    weight: 0.1,
    prompt:
      "If faces are present, are landmarks (eyes, nose, mouth, jawline) anatomically consistent and free of warping/blending seams?",
  },
  {
    id: "gan_artifact",
    name: "GAN / Diffusion Artifacts",
    category: "Generative",
    weight: 0.15,
    prompt:
      "Look for GAN/Diffusion telltales: symmetric eye reflections, waxy skin, garbled text, malformed ears/teeth/hands, background repetition.",
  },
  {
    id: "ai_generated",
    name: "AI-Generated Image Probability",
    category: "Generative",
    weight: 0.15,
    prompt:
      "Overall likelihood this image was fully synthesized by an AI model (Midjourney, SDXL, DALL-E, Flux, etc.). Higher score = more likely real.",
  },
  {
    id: "noise_analysis",
    name: "Sensor Noise Analysis",
    category: "Signal",
    weight: 0.08,
    prompt:
      "Consistency of sensor noise pattern across the image (real cameras produce uniform noise; AI/edited regions do not).",
  },
  {
    id: "compression_ela",
    name: "Compression / ELA",
    category: "Signal",
    weight: 0.1,
    prompt:
      "Error-Level-Analysis style reasoning: are compression artifacts uniform, or do localized regions show a different compression history (splicing)?",
  },
  {
    id: "lighting_consistency",
    name: "Lighting Consistency",
    category: "Physics",
    weight: 0.08,
    prompt:
      "Do all subjects/objects share a coherent light source direction, color temperature, and intensity?",
  },
  {
    id: "shadow_consistency",
    name: "Shadow Consistency",
    category: "Physics",
    weight: 0.07,
    prompt:
      "Do shadows fall in physically plausible directions and lengths for the apparent light source?",
  },
  {
    id: "reflection_consistency",
    name: "Reflection Consistency",
    category: "Physics",
    weight: 0.05,
    prompt: "Any reflections in eyes, glass, water — are they consistent with the scene?",
  },
  {
    id: "skin_texture",
    name: "Skin Texture Analysis",
    category: "Face",
    weight: 0.07,
    prompt:
      "Skin should show pores, subtle asymmetry, micro-variations. Over-smooth or plastic skin lowers the score.",
  },
  {
    id: "copy_move_forgery",
    name: "Copy-Move Forgery",
    category: "Manipulation",
    weight: 0.1,
    prompt: "Any regions that appear duplicated/cloned to hide or add content.",
  },
];

export const VIDEO_CHECKS: CheckSpec[] = [
  {
    id: "face_swap",
    name: "Face Swap Detection",
    category: "Face",
    weight: 0.15,
    prompt:
      "Face-swap indicators: blending seams around jawline, temporal jitter, mismatched skin tone with neck.",
  },
  {
    id: "lip_sync",
    name: "Lip Sync Consistency",
    category: "AV Sync",
    weight: 0.12,
    prompt:
      "Do mouth shapes match the phonemes in the audio? If audio missing, judge from mouth motion naturalness.",
  },
  {
    id: "head_movement",
    name: "Head Movement Naturalness",
    category: "Motion",
    weight: 0.08,
    prompt:
      "Micro-movements of head/neck should look natural, not robotic or unnaturally still.",
  },
  {
    id: "eye_blink",
    name: "Eye Blink Frequency",
    category: "Face",
    weight: 0.07,
    prompt:
      "Humans blink ~15-20x/min. Missing, irregular, or perfectly periodic blinks lower the score.",
  },
  {
    id: "temporal_consistency",
    name: "Temporal Consistency",
    category: "Motion",
    weight: 0.1,
    prompt:
      "Frame-to-frame flicker, warping, or identity drift across the analyzed frame.",
  },
  {
    id: "frame_interpolation",
    name: "Frame Interpolation Artifacts",
    category: "Motion",
    weight: 0.06,
    prompt: "Signs of AI frame interpolation or motion smoothing that shouldn't be there.",
  },
  {
    id: "background_consistency",
    name: "Background Consistency",
    category: "Scene",
    weight: 0.07,
    prompt:
      "Background should stay coherent — no morphing, disappearing objects, or repeating patterns.",
  },
  {
    id: "lighting_consistency",
    name: "Lighting Consistency",
    category: "Physics",
    weight: 0.07,
    prompt: "Lighting on subject vs background should agree.",
  },
  {
    id: "voice_video_sync",
    name: "Voice-Video Synchronization",
    category: "AV Sync",
    weight: 0.1,
    prompt: "Judge overall audiovisual coherence.",
  },
  {
    id: "ai_generation",
    name: "AI Video Generation",
    category: "Generative",
    weight: 0.12,
    prompt:
      "Likelihood this is fully AI-generated (Sora, Veo, Runway, Kling). Higher = more likely real.",
  },
  {
    id: "compression",
    name: "Compression Artifacts",
    category: "Signal",
    weight: 0.06,
    prompt:
      "Recompression / double-encoding indicators consistent with re-uploading or composite sources.",
  },
];

export const AUDIO_CHECKS: CheckSpec[] = [
  {
    id: "voice_clone",
    name: "Voice Cloning Detection",
    category: "Generative",
    weight: 0.2,
    prompt: "Neural vocoder / voice cloning fingerprints (ElevenLabs, PlayHT, Tortoise, XTTS).",
  },
  {
    id: "spectrogram",
    name: "Spectrogram Analysis",
    category: "Signal",
    weight: 0.12,
    prompt:
      "Judge spectral naturalness — real speech has organic harmonic decay and formant wobble.",
  },
  {
    id: "frequency_anomaly",
    name: "Frequency Anomalies",
    category: "Signal",
    weight: 0.1,
    prompt: "Bandwidth cutoffs, aliasing, or unnatural spectral holes.",
  },
  {
    id: "silence_artifacts",
    name: "Silence Artifacts",
    category: "Signal",
    weight: 0.08,
    prompt:
      "Are silences and breath gaps natural? TTS often has too-clean or missing silences.",
  },
  {
    id: "pitch_consistency",
    name: "Pitch Consistency",
    category: "Prosody",
    weight: 0.1,
    prompt:
      "Pitch contour should vary naturally; TTS is often too smooth or too regular.",
  },
  {
    id: "background_noise",
    name: "Background Noise Consistency",
    category: "Signal",
    weight: 0.08,
    prompt: "Room tone should be coherent throughout, not spliced or absent.",
  },
  {
    id: "ai_speech",
    name: "AI Speech Probability",
    category: "Generative",
    weight: 0.15,
    prompt:
      "Overall probability the audio is machine-generated speech. Higher = more likely human.",
  },
  {
    id: "speech_rhythm",
    name: "Speech Rhythm",
    category: "Prosody",
    weight: 0.09,
    prompt:
      "Natural pacing, hesitations, disfluencies. Overly uniform rhythm suggests synthesis.",
  },
  {
    id: "synthetic_voice",
    name: "Synthetic Voice Markers",
    category: "Generative",
    weight: 0.08,
    prompt: "Any other synthetic voice markers not captured above.",
  },
];

export function getChecksFor(mediaType: MediaType): CheckSpec[] {
  switch (mediaType) {
    case "video":
      return VIDEO_CHECKS;
    case "audio":
      return AUDIO_CHECKS;
    case "image":
      return IMAGE_CHECKS;
  }
}
