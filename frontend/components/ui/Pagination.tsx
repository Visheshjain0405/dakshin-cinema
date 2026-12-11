import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buildPaginationHref, cn } from "@/lib/utils";

interface PaginationProps {
  basePath: string;
  currentPage: number;
  totalPages: number;
  queryParams?: Record<string, string | undefined>;
  className?: string;
}

export function Pagination({
  basePath,
  currentPage,
  totalPages,
  queryParams,
  className,
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const maxVisible = 5;
  let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
  const end = Math.min(totalPages, start + maxVisible - 1);
  if (end - start + 1 < maxVisible) {
    start = Math.max(1, end - maxVisible + 1);
  }

  const pages = Array.from(
    { length: end - start + 1 },
    (_, idx) => start + idx
  );

  return (
    <nav
      aria-label="Pagination"
      className={cn(
        "flex flex-wrap items-center justify-between gap-4 border-t border-border pt-8",
        className
      )}
    >
      <p className="text-xs font-medium uppercase tracking-[0.14em] text-secondary">
        Page {currentPage} of {totalPages}
      </p>

      <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
        {currentPage > 1 ? (
          <Link
            href={buildPaginationHref(basePath, currentPage - 1, queryParams)}
            aria-label="Previous page"
            className="inline-flex h-10 items-center gap-1 border border-border bg-surface px-2.5 sm:px-3 text-xs font-semibold uppercase tracking-[0.12em] text-foreground transition-colors hover:border-foreground hover:text-accent"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Prev</span>
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex h-10 items-center gap-1 border border-border bg-muted/50 px-2.5 sm:px-3 text-xs font-semibold uppercase tracking-[0.12em] text-secondary/60"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Prev</span>
          </span>
        )}

        {pages.map((page) => {
          const isCurrent = page === currentPage;
          return (
            <Link
              key={page}
              href={buildPaginationHref(basePath, page, queryParams)}
              aria-current={isCurrent ? "page" : undefined}
              className={cn(
                "inline-flex h-10 w-9 sm:w-10 items-center justify-center border text-xs font-semibold transition-colors",
                isCurrent
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-surface text-foreground hover:border-foreground hover:text-accent"
              )}
            >
              {page}
            </Link>
          );
        })}

        {currentPage < totalPages ? (
          <Link
            href={buildPaginationHref(basePath, currentPage + 1, queryParams)}
            aria-label="Next page"
            className="inline-flex h-10 items-center gap-1 border border-border bg-surface px-2.5 sm:px-3 text-xs font-semibold uppercase tracking-[0.12em] text-foreground transition-colors hover:border-foreground hover:text-accent"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex h-10 items-center gap-1 border border-border bg-muted/50 px-2.5 sm:px-3 text-xs font-semibold uppercase tracking-[0.12em] text-secondary/60"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        )}
      </div>
    </nav>
  );
}
