import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";


/**
 * Client-side error boundary. TanStack Router has its own `errorComponent`
 * for route-level errors, but individual widgets (charts, voice assistant,
 * anything that fetches) benefit from a local boundary so one broken card
 * doesn't nuke the whole page.
 */
interface Props {
  children: ReactNode;
  /** Short label used in fallback UI and in the error report. */
  label?: string;
  /** Optional custom fallback renderer. */
  fallback?: (error: Error, reset: () => void) => ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(error, {
      boundary: "widget_error_boundary",
      label: this.props.label,
      componentStack: info.componentStack,
    });
  }

  private handleReset = () => this.setState({ error: null });

  render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;
    if (this.props.fallback) return this.props.fallback(error, this.handleReset);
    return <DefaultFallback error={error} label={this.props.label} onReset={this.handleReset} />;
  }
}

function DefaultFallback({
  error,
  label,
  onReset,
}: {
  error: Error;
  label?: string;
  onReset: () => void;
}) {
  return (
    <div className="glass rounded-2xl p-6 text-sm">
      <div className="flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-warning shrink-0 mt-0.5" />
        <div className="flex-1">
          <div className="font-medium">{label ? `${label} failed to render` : "Something went wrong here"}</div>
          <p className="text-muted-foreground mt-1">{error.message || "Unexpected client-side error."}</p>
          <button
            onClick={onReset}
            className="mt-3 inline-flex items-center rounded-lg border border-border bg-white/5 px-3 py-1.5 text-xs hover:bg-white/10"
          >
            Try again
          </button>
        </div>
      </div>
    </div>
  );
}
