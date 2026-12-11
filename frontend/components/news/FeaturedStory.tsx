import Image from "next/image";
import Link from "next/link";
import { Film } from "lucide-react";
import { formatEditorialDate } from "@/lib/utils";
import type { NewsArticle } from "@/types";

interface FeaturedStoryProps {
  article: NewsArticle;
}

export function FeaturedStory({ article }: FeaturedStoryProps) {
  const formattedDate = formatEditorialDate(article.publishedAt);
  const articleHref = `/news/${article.slug}`;

  return (
    <article className="group flex flex-col border border-border bg-surface">
      <Link
        href={articleHref}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-muted"
      >
        {article.image?.url ? (
          <Image
            src={article.image.url}
            alt={article.image.alt || article.title}
            fill
            priority
            fetchPriority="high"
            sizes="(max-width: 1024px) 100vw, 66vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 border-b border-border bg-muted/80 px-6 text-center">
            <Film
              className="h-8 w-8 text-secondary/70"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <span className="text-xs font-medium uppercase tracking-[0.18em] text-secondary">
              Dakshin Cinema Lead Feature
            </span>
          </div>
        )}
      </Link>

      <div className="p-4 sm:p-6 lg:p-8">
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.16em]">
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

        <h1 className="mt-3 font-editorial text-2xl font-bold leading-tight tracking-tight text-foreground transition-colors group-hover:text-accent sm:text-3xl lg:text-4xl">
          <Link href={articleHref}>{article.title}</Link>
        </h1>

        <p className="mt-4 max-w-3xl text-base leading-relaxed text-secondary">
          {article.excerpt}
        </p>

        <div className="mt-6 flex items-center justify-between border-t border-border pt-4 text-xs text-secondary">
          <span>By {article.author}</span>
          <span>{article.readTime}</span>
        </div>
      </div>
    </article>
  );
}
