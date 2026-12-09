import Link from "next/link";
import { cn, formatEditorialDate } from "@/lib/utils";
import type { NewsArticle } from "@/types";

interface CompactNewsCardProps {
  article: NewsArticle;
  className?: string;
}

export function CompactNewsCard({ article, className }: CompactNewsCardProps) {
  const formattedDate = formatEditorialDate(article.publishedAt);
  const articleHref = `/news/${article.slug}`;

  return (
    <article
      className={cn(
        "group flex items-start gap-4 border-b border-border py-4 last:border-b-0",
        className
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em]">
          <Link
            href={`/category/${article.categorySlug}`}
            className="text-accent hover:underline underline-offset-4"
          >
            {article.categoryName}
          </Link>
          {formattedDate && (
            <>
              <span className="text-border-strong" aria-hidden="true">
                /
              </span>
              <time
                dateTime={article.publishedAt}
                className="font-medium text-secondary"
              >
                {formattedDate}
              </time>
            </>
          )}
        </div>
        <h3 className="mt-1.5 font-editorial text-lg font-semibold leading-snug text-foreground transition-colors group-hover:text-accent">
          <Link href={articleHref}>{article.title}</Link>
        </h3>
      </div>
    </article>
  );
}
