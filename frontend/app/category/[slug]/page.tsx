import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/ui/Container";
import { Divider } from "@/components/ui/Divider";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Pagination } from "@/components/ui/Pagination";
import { Breadcrumb } from "@/components/news/Breadcrumb";
import { FeaturedStory } from "@/components/news/FeaturedStory";
import { NewsGrid } from "@/components/news/NewsGrid";
import { resolveCategory } from "@/config/categories";
import { fetchPublicCategories, getCategoryPageData } from "@/lib/api";
import { safeSerializeJsonLd } from "@/lib/articleSeo";
import {
  buildCategoryBreadcrumbJsonLd,
  buildCategoryMetadata,
} from "@/lib/categorySeo";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}

function parsePageParam(raw?: string): number {
  const parsed = Number.parseInt(raw || "1", 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
}

export async function generateMetadata({
  params,
  searchParams,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { page: pageParam } = await searchParams;
  const page = parsePageParam(pageParam);

  try {
    const categories = await fetchPublicCategories();
    const resolved = resolveCategory(slug, categories);
    return buildCategoryMetadata(resolved, page);
  } catch {
    const fallback = resolveCategory(slug, []);
    return buildCategoryMetadata(fallback, page);
  }
}

export default async function CategoryPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const { slug } = await params;
  const { page: pageParam } = await searchParams;
  const currentPage = parsePageParam(pageParam);

  const { resolved, articles, meta, error } = await getCategoryPageData(
    slug,
    currentPage,
    10
  );

  if (!resolved.isKnown) {
    notFound();
  }

  const breadcrumbSchema = buildCategoryBreadcrumbJsonLd(resolved);
  const showLead = currentPage === 1 && articles.length > 0;
  const leadArticle = showLead ? articles[0] : null;
  const gridArticles = showLead ? articles.slice(1) : articles;

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeSerializeJsonLd(breadcrumbSchema),
        }}
      />

      <main className="flex-1 py-8 sm:py-12">
        <Container>
          <Breadcrumb
            categoryName={resolved.name}
            categorySlug={resolved.canonicalSlug}
          />

          {/* Editorial Category Header */}
          <header className="border-b-2 border-foreground pb-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
              {resolved.eyebrow}
            </p>
            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-4">
              <h1 className="font-editorial text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                {resolved.name}
              </h1>
              {meta.total > 0 && (
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-secondary">
                  {meta.total} {meta.total === 1 ? "Article" : "Articles"}
                </p>
              )}
            </div>
            <p className="mt-3 max-w-3xl text-base leading-relaxed text-secondary">
              {resolved.description}
            </p>
          </header>

          <div className="mt-8 sm:mt-10">
            {error ? (
              <div>
                <ErrorState
                  statusCode={error.status}
                  title={`Unable to load ${resolved.name}`}
                  description={error.message}
                />
                <div className="mt-6 flex justify-center">
                  <Link
                    href={`/category/${resolved.canonicalSlug}`}
                    className="inline-flex h-10 items-center justify-center rounded-xs bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-accent hover:text-white"
                  >
                    Retry
                  </Link>
                </div>
              </div>
            ) : !resolved.backendExists ? (
              <EmptyState
                title={`${resolved.name} coverage is coming soon`}
                description="This section is configured in the publication and will display stories once articles are published under this category."
              />
            ) : articles.length === 0 ? (
              <EmptyState
                title={`No published ${resolved.name} stories yet`}
                description={`Published ${resolved.name} articles will appear here as soon as they go live.`}
              />
            ) : (
              <div className="space-y-10">
                {leadArticle && (
                  <section aria-label={`Featured ${resolved.name} story`}>
                    <FeaturedStory article={leadArticle} />
                  </section>
                )}

                {leadArticle && gridArticles.length > 0 && <Divider />}

                {gridArticles.length > 0 && (
                  <section aria-label={`${resolved.name} articles`}>
                    <NewsGrid articles={gridArticles} columns={3} />
                  </section>
                )}

                <Pagination
                  basePath={`/category/${resolved.canonicalSlug}`}
                  currentPage={meta.page}
                  totalPages={meta.totalPages}
                />
              </div>
            )}
          </div>
        </Container>
      </main>

      <Footer />
    </div>
  );
}
