import { cn } from "@/lib/utils";
import { NewsCard } from "@/components/news/NewsCard";
import type { NewsArticle } from "@/types";

interface NewsGridProps {
  articles: NewsArticle[];
  columns?: 2 | 3;
  className?: string;
}

export function NewsGrid({
  articles,
  columns = 3,
  className,
}: NewsGridProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-6 md:grid-cols-2",
        columns === 3 && "lg:grid-cols-3",
        className
      )}
    >
      {articles.map((article) => (
        <NewsCard key={article.id} article={article} />
      ))}
    </div>
  );
}
