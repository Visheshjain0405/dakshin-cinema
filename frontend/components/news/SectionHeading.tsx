import { ViewAllLink } from "@/components/news/ViewAllLink";
import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  title: string;
  eyebrow?: string;
  actionLabel?: string;
  actionHref?: string;
  id?: string;
  className?: string;
}

export function SectionHeading({
  title,
  eyebrow,
  actionLabel,
  actionHref,
  id,
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-4 border-b-2 border-foreground pb-3",
        className
      )}
    >
      <div>
        {eyebrow && (
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
            {eyebrow}
          </p>
        )}
        <h2
          id={id}
          className="font-editorial text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
        >
          {title}
        </h2>
      </div>

      {actionLabel && actionHref && (
        <ViewAllLink href={actionHref} label={actionLabel} />
      )}
    </div>
  );
}
