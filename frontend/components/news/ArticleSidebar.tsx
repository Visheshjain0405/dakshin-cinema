import Link from "next/link";
import { CompactNewsCard } from "@/components/news/CompactNewsCard";
import { SecondaryStory } from "@/components/news/SecondaryStory";
import { TableOfContents } from "@/components/news/TableOfContents";
import { primaryNavigation } from "@/config/navigation";
import type { CategorySummary, NewsArticle, TocItem } from "@/types";

interface ArticleSidebarProps {
  headings: TocItem[];
  relatedArticles: NewsArticle[];
  latestArticles: NewsArticle[];
  categories: CategorySummary[];
}

export function ArticleSidebar({
  headings,
  relatedArticles,
  latestArticles,
  categories,
}: ArticleSidebarProps) {
  const categoryLinks =
    categories.length > 0
      ? categories.map((cat) => ({
          label: cat.name,
          href: `/category/${cat.slug}`,
        }))
      : primaryNavigation.filter((item) => item.href.startsWith("/category/"));

  return (
    <aside aria-label="Article sidebar" className="space-y-8">
      {/* Sticky Desktop TOC */}
      {headings.length > 0 && (
        <div className="hidden lg:block lg:sticky lg:top-28">
          <TableOfContents headings={headings} />
        </div>
      )}

      {/* Related Stories */}
      {relatedArticles.length > 0 && (
        <section
          aria-labelledby="sidebar-related-heading"
          className="border border-border bg-surface p-5"
        >
          <div className="mb-4 border-b-2 border-foreground pb-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
              Keep Reading
            </p>
            <h2
              id="sidebar-related-heading"
              className="mt-0.5 font-editorial text-xl font-bold text-foreground"
            >
              Related Stories
            </h2>
          </div>
          <div>
            {relatedArticles.slice(0, 3).map((article) => (
              <SecondaryStory key={`sidebar-rel-${article.id}`} article={article} />
            ))}
          </div>
        </section>
      )}

      {/* Latest News */}
      {latestArticles.length > 0 && (
        <section
          aria-labelledby="sidebar-latest-heading"
          className="border border-border bg-surface p-5"
        >
          <div className="mb-2 border-b-2 border-foreground pb-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
              Newsroom Feed
            </p>
            <h2
              id="sidebar-latest-heading"
              className="mt-0.5 font-editorial text-xl font-bold text-foreground"
            >
              Latest News
            </h2>
          </div>
          <div>
            {latestArticles.slice(0, 4).map((article) => (
              <CompactNewsCard
                key={`sidebar-latest-${article.id}`}
                article={article}
              />
            ))}
          </div>
        </section>
      )}

      {/* Categories */}
      <section
        aria-labelledby="sidebar-categories-heading"
        className="border border-border bg-surface p-5"
      >
        <div className="mb-4 border-b-2 border-foreground pb-2">
          <h2
            id="sidebar-categories-heading"
            className="font-editorial text-lg font-bold text-foreground"
          >
            Explore Sections
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {categoryLinks.map((cat) => (
            <Link
              key={cat.href}
              href={cat.href}
              className="inline-flex items-center border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-foreground hover:text-accent"
            >
              {cat.label}
            </Link>
          ))}
        </div>
      </section>
    </aside>
  );
}
