import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { BreakingNewsTicker } from "@/components/layout/BreakingNewsTicker";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/ui/Container";
import { Divider } from "@/components/ui/Divider";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { HeroSection } from "@/components/news/HeroSection";
import { LatestNewsSection } from "@/components/news/LatestNewsSection";
import { CategoryNewsSection } from "@/components/news/CategoryNewsSection";
import { CompactNewsCard } from "@/components/news/CompactNewsCard";
import { SectionHeading } from "@/components/news/SectionHeading";
import { siteConfig } from "@/config/site";
import { buildCategorySections, getHomepageData } from "@/lib/api";
import { safeSerializeJsonLd } from "@/lib/articleSeo";
import { buildHomepageJsonLd } from "@/lib/seoHome";

export const metadata: Metadata = {
  title: `${siteConfig.name} — Indian Cinema News, Reviews & OTT Updates`,
  description: siteConfig.description,
  alternates: {
    canonical: `${siteConfig.url}/`,
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    url: siteConfig.url,
    siteName: siteConfig.name,
    title: `${siteConfig.name} — Indian Cinema News, Reviews & OTT Updates`,
    description: siteConfig.description,
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} — Indian Cinema News, Reviews & OTT Updates`,
    description: siteConfig.description,
    creator: siteConfig.twitterHandle,
  },
};

export default async function HomePage() {
  const { articles, categories, error } = await getHomepageData();

  const leadArticle = articles[0] ?? null;
  const supportingArticles = articles.slice(1, 5);
  const latestNewsArticles =
    articles.length > 5 ? articles.slice(5, 11) : articles.slice(0, 6);
  const categorySections = buildCategorySections(articles, categories);
  const latestUpdates = articles.slice(0, 6);
  const { organizationSchema, websiteSchema } = buildHomepageJsonLd();

  return (
    <div className="flex min-h-screen flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeSerializeJsonLd(organizationSchema),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeSerializeJsonLd(websiteSchema),
        }}
      />
      <Header />
      {/* Ticker hides automatically when no breaking/trending items are provided */}
      <BreakingNewsTicker items={[]} />

      <main className="flex-1 py-8 sm:py-12">
        <Container>
          {error ? (
            <ErrorState
              statusCode={error.status}
              description={
                error.status === 401
                  ? "Public news endpoints are not yet enabled on the backend API."
                  : error.message
              }
            />
          ) : !leadArticle ? (
            <EmptyState
              title="No published stories available"
              description="Published articles from Dakshin Cinema will appear here once stories are published."
            />
          ) : (
            <div className="space-y-12 sm:space-y-16">
              {/* Main Hero Section */}
              <HeroSection
                leadArticle={leadArticle}
                supportingArticles={supportingArticles}
              />

              <Divider />

              {/* Latest News */}
              <LatestNewsSection articles={latestNewsArticles} />

              {/* Category Sections: Telugu, Tamil, Malayalam, Kannada, Bollywood, OTT */}
              {categorySections.map((section) => (
                <div key={section.slug} className="space-y-12 sm:space-y-16">
                  <Divider />
                  <CategoryNewsSection
                    title={section.title}
                    eyebrow={section.eyebrow}
                    slug={section.slug}
                    articles={section.articles}
                  />
                </div>
              ))}

              <Divider />

              {/* Latest Updates (used instead of fabricated trending rankings) */}
              <section aria-labelledby="latest-updates-heading">
                <SectionHeading
                  id="latest-updates-heading"
                  eyebrow="Chronological Feed"
                  title="Latest Updates"
                  actionLabel="View All"
                  actionHref="/category/all"
                />
                <div className="mt-6 grid grid-cols-1 gap-x-8 border border-border bg-surface px-4 py-2 sm:px-6 md:grid-cols-2">
                  {latestUpdates.map((article) => (
                    <CompactNewsCard key={`update-${article.id}`} article={article} />
                  ))}
                </div>
              </section>
            </div>
          )}
        </Container>
      </main>

      <Footer />
    </div>
  );
}
