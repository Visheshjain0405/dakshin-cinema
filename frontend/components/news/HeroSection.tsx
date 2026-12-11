import { FeaturedStory } from "@/components/news/FeaturedStory";
import { SecondaryStory } from "@/components/news/SecondaryStory";
import type { NewsArticle } from "@/types";

interface HeroSectionProps {
  leadArticle: NewsArticle;
  supportingArticles: NewsArticle[];
}

export function HeroSection({
  leadArticle,
  supportingArticles,
}: HeroSectionProps) {
  return (
    <section aria-label="Featured cinema stories">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <FeaturedStory article={leadArticle} />
        </div>

        <aside
          aria-label="Top supporting stories"
          className="flex flex-col border border-border bg-surface p-4 sm:p-6 lg:col-span-4"
        >
          <div className="mb-4 border-b-2 border-foreground pb-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
              In Focus
            </p>
            <h2 className="mt-0.5 font-editorial text-xl font-bold text-foreground">
              Top Dispatches
            </h2>
          </div>

          <div className="flex flex-1 flex-col justify-between">
            {supportingArticles.length > 0 ? (
              supportingArticles.map((article) => (
                <SecondaryStory key={article.id} article={article} />
              ))
            ) : (
              <p className="py-6 text-sm text-secondary">
                More supporting stories will appear here as new articles are
                published.
              </p>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
