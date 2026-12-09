import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface ErrorStateProps {
  title?: string;
  description?: string;
  statusCode?: number;
  className?: string;
}

export function ErrorState({
  title = "Unable to load published news",
  description = "Our newsroom feed is temporarily unavailable. Please check back shortly.",
  statusCode,
  className,
}: ErrorStateProps) {
  return (
    <section
      role="alert"
      className={cn(
        "border border-border-strong bg-surface p-8 sm:p-12 text-center",
        className
      )}
    >
      <div className="mx-auto flex h-11 w-11 items-center justify-center border border-border bg-muted text-accent">
        <AlertCircle className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
      </div>
      <h2 className="mt-4 font-editorial text-2xl font-bold text-foreground">
        {title}
      </h2>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-secondary">
        {description}
      </p>
      {statusCode !== undefined && statusCode > 0 && (
        <p className="mt-3 text-xs font-medium uppercase tracking-[0.14em] text-secondary">
          Service Status: HTTP {statusCode}
        </p>
      )}
    </section>
  );
}
