import { motion } from "framer-motion";
import { Activity, ShieldAlert, ShieldCheck, TrendingUp } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { HeadlineStat } from "../data/mock";

const ICONS: Record<HeadlineStat["iconName"], LucideIcon> = {
  activity: Activity,
  "shield-check": ShieldCheck,
  "shield-alert": ShieldAlert,
  "trending-up": TrendingUp,
};

export function StatCard({ stat, index }: { stat: HeadlineStat; index: number }) {
  const Icon = ICONS[stat.iconName];
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="glass rounded-2xl p-5 relative overflow-hidden"
    >
      <div
        aria-hidden
        className="absolute -top-8 -right-8 h-24 w-24 rounded-full opacity-20 blur-2xl"
        style={{ background: stat.accent }}
      />
      <div className="flex items-center justify-between">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5">
          <Icon className="h-4 w-4" style={{ color: stat.accent }} aria-hidden />
        </div>
        <span className="text-xs font-mono" style={{ color: stat.accent }}>
          {stat.delta}
        </span>
      </div>
      <div className="mt-4 text-3xl font-semibold">{stat.value}</div>
      <div className="text-xs text-muted-foreground mt-1">{stat.label}</div>
    </motion.div>
  );
}
