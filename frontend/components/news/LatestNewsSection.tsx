import { SectionHeading } from "@/components/news/SectionHeading";
import { NewsGrid } from "@/components/news/NewsGrid";
import { EmptyState } from "@/components/ui/EmptyState";
import type { NewsArticle } from "@/types";

interface LatestNewsSectionProps {
  articles: NewsArticle[];
  title?: string;
  eyebrow?: string;
  actionHref?: string;
  actionLabel?: string;
}

export function LatestNewsSection({
  articles,
  title = "Latest News",
  eyebrow = "Editorial Desk",
  actionHref = "/category/all",
  actionLabel = "View All",
}: LatestNewsSectionProps) {
  return (
    <section aria-labelledby="latest-news-heading">
      <SectionHeading
        eyebrow={eyebrow}
        title={title}
        actionLabel={actionLabel}
        actionHref={actionHref}
      />

      {articles.length > 0 ? (
        <NewsGrid articles={articles} className="mt-6" />
      ) : (
        <EmptyState
          className="mt-6"
          title="No published articles available"
          description="Published cinema news stories will appear here automatically."
        />
      )}
    </section>
  );
}
