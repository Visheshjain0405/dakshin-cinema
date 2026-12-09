import { Newspaper } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title?: string;
  description?: string;
  className?: string;
}

export function EmptyState({
  title = "No published stories yet",
  description = "New editorial coverage for this section will appear here as soon as it is published.",
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center border border-border bg-surface px-6 py-10 text-center",
        className
      )}
    >
      <Newspaper
        className="h-6 w-6 text-secondary/70"
        strokeWidth={1.5}
        aria-hidden="true"
      />
      <h3 className="mt-3 font-editorial text-lg font-semibold text-foreground">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-secondary">
        {description}
      </p>
    </div>
  );
}
