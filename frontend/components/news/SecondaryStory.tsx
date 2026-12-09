import Image from "next/image";
import Link from "next/link";
import { Film } from "lucide-react";
import { formatEditorialDate } from "@/lib/utils";
import type { NewsArticle } from "@/types";

interface SecondaryStoryProps {
  article: NewsArticle;
}

export function SecondaryStory({ article }: SecondaryStoryProps) {
  const formattedDate = formatEditorialDate(article.publishedAt);
  const articleHref = `/news/${article.slug}`;

  return (
    <article className="group flex items-start gap-4 border-b border-border py-4 first:pt-0 last:border-b-0 last:pb-0">
      <Link
        href={articleHref}
        className="relative h-20 w-24 shrink-0 overflow-hidden border border-border bg-muted sm:h-22 sm:w-28"
      >
        {article.image?.url ? (
          <Image
            src={article.image.url}
            alt={article.image.alt || article.title}
            fill
            loading="lazy"
            sizes="112px"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-muted">
            <Film
              className="h-4 w-4 text-secondary/70"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </div>
        )}
      </Link>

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

        <h2 className="mt-1.5 line-clamp-3 font-editorial text-base font-bold leading-snug text-foreground transition-colors group-hover:text-accent sm:text-lg">
          <Link href={articleHref}>{article.title}</Link>
        </h2>
      </div>
    </article>
  );
}
