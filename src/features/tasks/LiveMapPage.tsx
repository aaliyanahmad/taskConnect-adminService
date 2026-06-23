import { lazy, Suspense, Component, type ReactNode } from "react";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";

const LiveMapContent = lazy(() => import("./LiveMapContent"));

class MapErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; error: string }> {
  state = { hasError: false, error: "" };
  static getDerivedStateFromError(err: Error) { return { hasError: true, error: err.message }; }
  render() {
    if (this.state.hasError) {
      return (
        <div className="space-y-4">
          <PageHeader title="Live Map" description="Geographic distribution of active tasks." />
          <EmptyState title="Map failed to load" description={this.state.error} />
        </div>
      );
    }
    return this.props.children;
  }
}

export function LiveMapPage() {
  return (
    <MapErrorBoundary>
      <Suspense fallback={<LoadingSkeleton rows={8} />}>
        <LiveMapContent />
      </Suspense>
    </MapErrorBoundary>
  );
}
