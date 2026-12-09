import Link from "next/link";
import { ChevronRight } from "lucide-react";

interface BreadcrumbProps {
  categoryName?: string;
  categorySlug?: string;
  articleTitle?: string;
  currentLabel?: string;
}

export function Breadcrumb({
  categoryName,
  categorySlug,
  articleTitle,
  currentLabel,
}: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="flex flex-wrap items-center gap-1.5 text-xs text-secondary">
        <li>
          <Link
            href="/"
            className="font-medium transition-colors hover:text-accent"
          >
            Home
          </Link>
        </li>
        <li aria-hidden="true">
          <ChevronRight className="h-3.5 w-3.5 text-border-strong" />
        </li>

        {currentLabel ? (
          <li aria-current="page" className="font-medium text-foreground">
            {currentLabel}
          </li>
        ) : articleTitle && categoryName && categorySlug ? (
          <>
            <li>
              <Link
                href={`/category/${categorySlug}`}
                className="font-medium transition-colors hover:text-accent"
              >
                {categoryName}
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-3.5 w-3.5 text-border-strong" />
            </li>
            <li
              aria-current="page"
              className="min-w-0 max-w-[240px] truncate font-medium text-foreground sm:max-w-md"
            >
              {articleTitle}
            </li>
          </>
        ) : (
          <li aria-current="page" className="font-medium text-foreground">
            {categoryName}
          </li>
        )}
      </ol>
    </nav>
  );
}
