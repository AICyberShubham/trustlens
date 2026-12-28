import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";

/**
 * Neutral empty state — mostly used on the history and dashboard pages when
 * there's nothing to show yet. Small on purpose; we don't want it to
 * dominate the layout.
 */
export function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="glass rounded-2xl p-10 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white/5 text-muted-foreground">
        {icon ?? <AlertTriangle className="h-5 w-5" />}
      </div>
      <h3 className="mt-4 text-lg font-semibold">{title}</h3>
      {description && (
        <p className="mt-1 text-sm text-muted-foreground max-w-sm mx-auto">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
