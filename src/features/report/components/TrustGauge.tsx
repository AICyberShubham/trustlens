import { motion } from "framer-motion";

import { verdictColor, type VerdictLevel } from "@/domain/analysis";

/**
 * Radial trust-score gauge. Extracted from the old `TrustScoreCard` so we
 * can reuse it in dashboards later without pulling the surrounding layout.
 */
export function TrustGauge({
  score,
  verdict,
  size = 220,
}: {
  score: number;
  verdict: VerdictLevel;
  size?: number;
}) {
  const color = verdictColor(verdict);
  const radius = size * 0.42;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth="10"
          className="fill-none stroke-white/5"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth="10"
          fill="none"
          stroke={color}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.4, ease: "easeOut" }}
          style={{ filter: `drop-shadow(0 0 12px ${color})` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
          className="text-5xl font-display font-semibold"
          style={{ color }}
        >
          {score}
        </motion.div>
        <div className="text-xs font-mono text-muted-foreground mt-1">/ 100 TRUST</div>
      </div>
    </div>
  );
}
