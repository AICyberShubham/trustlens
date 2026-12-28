/**
 * Demo data for the marketing dashboard.
 *
 * In production this would be a `useQuery(dashboardMetrics)` — we're
 * hard-coding it so the demo runs offline. Numbers were chosen to look
 * plausible for a mid-scale customer, not to match anything real.
 *
 * TODO: swap for a real server function backed by aggregate reports
 * once we have a persistence layer (right now history is per-browser only).
 */

export interface TrendPoint {
  day: string;
  verified: number;
  fakes: number;
}

export interface DistributionSlice {
  name: string;
  value: number;
  color: string;
}

export interface TypeVolumePoint {
  type: string;
  count: number;
}

// Deterministic pseudo-trend (seed 42) so the chart doesn't wiggle between
// renders. Real data will replace this.
export const DASHBOARD_TREND: TrendPoint[] = Array.from({ length: 14 }).map((_, i) => ({
  day: `D${i + 1}`,
  verified: 40 + Math.round(Math.sin(i / 2) * 15 + i * 2 + ((i * 7) % 10)),
  fakes: 4 + Math.round(Math.abs(Math.cos(i / 3)) * 8 + ((i * 3) % 4)),
}));

export const DASHBOARD_DISTRIBUTION: DistributionSlice[] = [
  { name: "Authentic", value: 62, color: "oklch(0.75 0.18 155)" },
  { name: "Suspicious", value: 24, color: "oklch(0.8 0.17 80)" },
  { name: "Manipulated", value: 14, color: "oklch(0.65 0.24 25)" },
];

export const DASHBOARD_BY_TYPE: TypeVolumePoint[] = [
  { type: "Image", count: 128 },
  { type: "Video", count: 74 },
  { type: "Audio", count: 41 },
];

export interface HeadlineStat {
  label: string;
  value: string;
  delta: string;
  accent: string;
  iconName: "activity" | "shield-check" | "shield-alert" | "trending-up";
}

export const DASHBOARD_HEADLINE_STATS: HeadlineStat[] = [
  { label: "Files Verified", value: "1,284", delta: "+18%", iconName: "activity", accent: "var(--cyber-blue)" },
  { label: "Authentic", value: "796", delta: "+12%", iconName: "shield-check", accent: "var(--success)" },
  { label: "Manipulated Detected", value: "182", delta: "+34%", iconName: "shield-alert", accent: "var(--danger)" },
  { label: "Avg Trust Score", value: "78.4", delta: "+2.1", iconName: "trending-up", accent: "var(--cyber-purple)" },
];
