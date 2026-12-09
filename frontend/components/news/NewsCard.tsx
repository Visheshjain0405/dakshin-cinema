import Image from "next/image";
import Link from "next/link";
import { Film } from "lucide-react";
import { cn, formatEditorialDate } from "@/lib/utils";
import type { NewsArticle } from "@/types";

interface NewsCardProps {
  article: NewsArticle;
  priority?: boolean;
  className?: string;
}

export function NewsCard({
  article,
  priority = false,
  className,
}: NewsCardProps) {
  const formattedDate = formatEditorialDate(article.publishedAt);
  const articleHref = `/news/${article.slug}`;

  return (
    <article
      className={cn(
        "group flex flex-col border border-border bg-surface transition-colors duration-150 hover:border-border-strong",
        className
      )}
    >
      <Link
        href={articleHref}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-muted"
      >
        {article.image?.url ? (
          <Image
            src={article.image.url}
            alt={article.image.alt || article.title}
            fill
            priority={priority}
            loading={priority ? undefined : "lazy"}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 border-b border-border bg-muted/80 px-4 text-center">
            <Film
              className="h-6 w-6 text-secondary/70"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-secondary">
              Dakshin Cinema
            </span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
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

        <h3 className="mt-2.5 font-editorial text-xl font-bold leading-snug text-foreground transition-colors group-hover:text-accent">
          <Link href={articleHref}>{article.title}</Link>
        </h3>

        <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-secondary">
          {article.excerpt}
        </p>

        <div className="mt-auto flex items-center justify-between border-t border-border pt-3.5 text-xs text-secondary mt-4">
          <span>{article.author}</span>
          <span>{article.readTime}</span>
        </div>
      </div>
    </article>
  );
}
