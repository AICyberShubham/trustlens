import { createFileRoute } from "@tanstack/react-router";

import {
  DistributionChart,
  TrendChart,
  VolumeByTypeChart,
} from "@/features/dashboard/components/Charts";
import { RecentVerifications } from "@/features/dashboard/components/RecentVerifications";
import { StatCard } from "@/features/dashboard/components/StatCard";
import {
  DASHBOARD_BY_TYPE,
  DASHBOARD_DISTRIBUTION,
  DASHBOARD_HEADLINE_STATS,
  DASHBOARD_TREND,
} from "@/features/dashboard/data/mock";
import { DEMO_REPORTS } from "@/features/report/data/demo";
import { loadHistory } from "@/features/report/lib/storage";
import { ErrorBoundary } from "@/shared/ui/ErrorBoundary";
import { PageHeader } from "@/shared/ui/PageHeader";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — TruthLens AI" },
      {
        name: "description",
        content:
          "Live overview of verification activity, trust distribution, and threat trends.",
      },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  // History is browser-only; keep server render lightweight and hydrate.
  const [recent, setRecent] = useState(DEMO_REPORTS);
  useEffect(() => {
    const local = loadHistory();
    setRecent(local.length ? local.slice(0, 8) : DEMO_REPORTS);
  }, []);

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description="Example figures showing how activity would appear."
        trailing={
          <div className="text-xs font-mono text-muted-foreground border border-border rounded-full px-3 py-1.5 bg-white/5">
            Sample data
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {DASHBOARD_HEADLINE_STATS.map((stat, index) => (
          <StatCard key={stat.label} stat={stat} index={index} />
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="glass rounded-2xl p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold">Verification Trend</h3>
              <p className="text-xs text-muted-foreground">
                Last 14 days · authentic vs manipulated
              </p>
            </div>
          </div>
          <ErrorBoundary label="Verification trend">
            <div className="h-64">
              <TrendChart data={DASHBOARD_TREND} />
            </div>
          </ErrorBoundary>
        </div>

        <div className="glass rounded-2xl p-6">
          <h3 className="font-semibold">Trust Distribution</h3>
          <p className="text-xs text-muted-foreground mb-4">This month</p>
          <ErrorBoundary label="Trust distribution">
            <div className="h-56">
              <DistributionChart data={DASHBOARD_DISTRIBUTION} />
            </div>
          </ErrorBoundary>
          <ul className="space-y-2 mt-2">
            {DASHBOARD_DISTRIBUTION.map((slice) => (
              <li key={slice.name} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: slice.color }}
                  />
                  {slice.name}
                </span>
                <span className="font-mono text-muted-foreground">{slice.value}%</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="glass rounded-2xl p-6">
          <h3 className="font-semibold">By File Type</h3>
          <p className="text-xs text-muted-foreground mb-4">Files verified this month</p>
          <ErrorBoundary label="Volume by type">
            <div className="h-56">
              <VolumeByTypeChart data={DASHBOARD_BY_TYPE} />
            </div>
          </ErrorBoundary>
        </div>

        <div className="glass rounded-2xl p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Recent Verifications</h3>
            <span className="text-xs font-mono text-muted-foreground">
              {recent.length} entries
            </span>
          </div>
          <RecentVerifications reports={recent} />
        </div>
      </div>
    </section>
  );
}
