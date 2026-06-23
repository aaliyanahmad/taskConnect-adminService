import { Construction } from "lucide-react";
import { PageHeader } from "./PageHeader";

interface PlaceholderPageProps {
  title: string;
  description?: string;
}

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <div>
      <PageHeader title={title} description={description} />
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/30 py-20">
        <Construction className="h-10 w-10 text-muted-foreground/40 mb-3" />
        <p className="text-sm font-medium text-muted-foreground">Coming soon</p>
        <p className="text-xs text-muted-foreground/70 mt-1">This section is under development.</p>
      </div>
    </div>
  );
}
