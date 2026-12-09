import { NewsGrid } from "@/components/news/NewsGrid";
import { SectionHeading } from "@/components/news/SectionHeading";
import type { NewsArticle } from "@/types";

interface RelatedArticlesSectionProps {
  articles: NewsArticle[];
  categoryName: string;
  categorySlug: string;
}

export function RelatedArticlesSection({
  articles,
  categoryName,
  categorySlug,
}: RelatedArticlesSectionProps) {
  if (!articles.length) {
    return null;
  }

  return (
    <section aria-labelledby="related-articles-heading">
      <SectionHeading
        id="related-articles-heading"
        eyebrow="More From Dakshin Cinema"
        title="Related Articles"
        actionLabel={`More in ${categoryName}`}
        actionHref={`/category/${categorySlug}`}
      />
      <NewsGrid articles={articles} columns={3} className="mt-6" />
    </section>
  );
}
