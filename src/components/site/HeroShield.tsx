import { motion } from "framer-motion";
import { ShieldCheck } from "lucide-react";

/**
 * Centerpiece hero visual — a pulsing shield surrounded by two slow-rotating
 * orbital rings and floating "secure node" dots. Pure SVG/CSS, no canvas.
 */
export function HeroShield() {
  const nodes = [
    { angle: 0, r: 138 },
    { angle: 55, r: 138 },
    { angle: 118, r: 138 },
    { angle: 205, r: 138 },
    { angle: 285, r: 138 },
    { angle: 30, r: 200 },
    { angle: 150, r: 200 },
    { angle: 260, r: 200 },
  ];

  return (
    <div className="relative mx-auto flex items-center justify-center" style={{ width: 480, height: 480 }}>
      {/* Soft glow backdrop */}
      <div
        aria-hidden
        className="absolute inset-0 rounded-full blur-3xl opacity-60"
        style={{
          background:
            "radial-gradient(circle, oklch(0.55 0.20 260 / 0.55), transparent 60%)",
        }}
      />

      {/* Concentric rings */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="absolute h-[300px] w-[300px] rounded-full border border-white/[0.07]" />
        <div className="absolute h-[400px] w-[400px] rounded-full border border-white/[0.05]" />
        <div className="absolute h-[480px] w-[480px] rounded-full border border-white/[0.03]" />
      </div>

      {/* Dashed slow-spin ring */}
      <svg
        aria-hidden
        viewBox="0 0 480 480"
        className="absolute inset-0 animate-ring-spin"
      >
        <circle
          cx="240"
          cy="240"
          r="200"
          fill="none"
          stroke="url(#hero-ring)"
          strokeWidth="1.2"
          strokeDasharray="2 8"
          opacity="0.55"
        />
        <defs>
          <linearGradient id="hero-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="oklch(0.68 0.20 245)" />
            <stop offset="100%" stopColor="oklch(0.62 0.20 290)" />
          </linearGradient>
        </defs>
      </svg>

      {/* Secure nodes */}
      {nodes.map((n, i) => {
        const x = 240 + Math.cos((n.angle * Math.PI) / 180) * n.r;
        const y = 240 + Math.sin((n.angle * Math.PI) / 180) * n.r;
        return (
          <motion.div
            key={i}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4 + i * 0.08, duration: 0.6 }}
            className="absolute h-2.5 w-2.5 rounded-full bg-cyber-cyan"
            style={{
              left: x - 5,
              top: y - 5,
              boxShadow: "0 0 12px oklch(0.78 0.13 220 / 0.9)",
            }}
          />
        );
      })}

      {/* Pulse waves */}
      <div className="absolute h-32 w-32 rounded-full border border-cyber-blue/40 animate-shield-pulse" />
      <div
        className="absolute h-32 w-32 rounded-full border border-cyber-purple/40 animate-shield-pulse"
        style={{ animationDelay: "1.2s" }}
      />

      {/* Shield core */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="relative flex h-32 w-32 items-center justify-center rounded-xl animate-pulse-glow"
        style={{ background: "var(--gradient-cyber)" }}
      >
        <div className="absolute inset-1 rounded-xl bg-background/40" />
        <ShieldCheck className="relative h-14 w-14 text-white" aria-hidden />
      </motion.div>
    </div>
  );
}
