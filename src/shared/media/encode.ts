/**
 * Browser-side media helpers used by the upload flow.
 *
 * Pulled out of the route so we can:
 *   - unit-test the canvas → base64 flow with a jsdom + canvas polyfill,
 *   - swap the still-frame strategy for a multi-frame sampler later
 *     (see TODO in `extractRepresentativeVideoFrame`).
 */

import type { MediaType } from "@/domain/analysis";

export interface EncodedMedia {
  base64: string;
  mime: string;
}

export function detectMediaType(file: File): MediaType {
  if (file.type.startsWith("video/")) return "video";
  if (file.type.startsWith("audio/")) return "audio";
  return "image";
}

const DEFAULT_MAX_DIM = 1280;
const JPEG_QUALITY = 0.9;

/**
 * Downscale an image (if needed) and return its base64 payload.
 *
 * We downscale because a 4032×3024 phone JPEG round-trips at ~3MB base64 —
 * that's slow to upload and adds nothing to model accuracy at Gemini's
 * effective vision resolution.
 */
export async function encodeImageDownscaled(
  file: File,
  maxDim: number = DEFAULT_MAX_DIM,
): Promise<EncodedMedia> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    const { width, height } = fitWithin(img.width, img.height, maxDim);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable in this browser.");
    ctx.drawImage(img, 0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
    return { base64: extractBase64(dataUrl), mime: "image/jpeg" };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Grab a still frame from the middle of a video for image-model analysis.
 *
 * TODO: sample 3 frames (start / middle / end) and let the service
 * layer average them once we've validated the model can handle that many
 * images in a single call without going over the context budget.
 */
export async function extractRepresentativeVideoFrame(
  file: File,
  maxDim: number = DEFAULT_MAX_DIM,
): Promise<EncodedMedia> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const video = document.createElement("video");
    video.preload = "auto";
    video.muted = true;
    video.playsInline = true;
    video.src = objectUrl;

    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("Could not read this video file."));
    });

    // Middle of the clip, guarded against 0-length / non-finite durations.
    const rawTarget = video.duration * 0.5;
    const seekTo = Number.isFinite(rawTarget) ? Math.max(0.1, rawTarget) : 0;
    await seekVideo(video, seekTo);

    const { width, height } = fitWithin(video.videoWidth, video.videoHeight, maxDim);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable in this browser.");
    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
    return { base64: extractBase64(dataUrl), mime: "image/jpeg" };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/** Read raw file bytes and return base64 with no `data:` prefix. */
export async function encodeFileRaw(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

// ---------- internals ----------

function fitWithin(width: number, height: number, maxDim: number) {
  const scale = Math.min(1, maxDim / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read this image file."));
    img.src = src;
  });
}

function seekVideo(video: HTMLVideoElement, time: number): Promise<void> {
  return new Promise((resolve, reject) => {
    video.onseeked = () => resolve();
    video.onerror = () => reject(new Error("Seek failed while extracting frame."));
    video.currentTime = time;
  });
}

function extractBase64(dataUrl: string): string {
  const comma = dataUrl.indexOf(",");
  return comma >= 0 ? dataUrl.slice(comma + 1) : "";
}
