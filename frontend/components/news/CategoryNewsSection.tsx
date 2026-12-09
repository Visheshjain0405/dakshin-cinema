import { SectionHeading } from "@/components/news/SectionHeading";
import { NewsGrid } from "@/components/news/NewsGrid";
import { EmptyState } from "@/components/ui/EmptyState";
import type { NewsArticle } from "@/types";

interface CategoryNewsSectionProps {
  title: string;
  eyebrow: string;
  slug: string;
  articles: NewsArticle[];
}

export function CategoryNewsSection({
  title,
  eyebrow,
  slug,
  articles,
}: CategoryNewsSectionProps) {
  return (
    <section aria-labelledby={`section-${slug}`}>
      <SectionHeading
        eyebrow={eyebrow}
        title={title}
        actionLabel="View All"
        actionHref={`/category/${slug}`}
      />

      {articles.length > 0 ? (
        <NewsGrid articles={articles} className="mt-6" />
      ) : (
        <EmptyState
          className="mt-6"
          title={`No published ${title} stories yet`}
          description={`New ${title} updates will appear here as soon as they are published.`}
        />
      )}
    </section>
  );
}
