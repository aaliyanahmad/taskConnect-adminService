import { ShieldX } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export function ForbiddenPage() {
  return (
    <div className="flex h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <ShieldX className="h-12 w-12 text-destructive/60" />
      <h1 className="text-2xl font-bold">403 — Forbidden</h1>
      <p className="text-sm text-muted-foreground max-w-sm">
        Your admin role does not have permission to access this section.
      </p>
      <Button asChild variant="outline">
        <Link to="/">Back to Dashboard</Link>
      </Button>
    </div>
  );
}
