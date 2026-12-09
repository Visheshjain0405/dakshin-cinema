import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SearchBox } from "@/components/layout/SearchBox";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Pagination } from "@/components/ui/Pagination";
import { Breadcrumb } from "@/components/news/Breadcrumb";
import { NewsGrid } from "@/components/news/NewsGrid";
import { getSearchPageData, normalizeSearchQuery } from "@/lib/api";
import { buildSearchMetadata } from "@/lib/searchSeo";

interface SearchPageProps {
  searchParams: Promise<{ q?: string; page?: string }>;
}

function parsePageParam(raw?: string): number {
  const parsed = Number.parseInt(raw || "1", 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
}

export async function generateMetadata({
  searchParams,
}: SearchPageProps): Promise<Metadata> {
  const { q, page: pageParam } = await searchParams;
  const page = parsePageParam(pageParam);
  return buildSearchMetadata(q, page);
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q, page: pageParam } = await searchParams;
  const rawQuery = normalizeSearchQuery(q);
  const currentPage = parsePageParam(pageParam);

  const { query, articles, meta, error } = await getSearchPageData(
    rawQuery,
    currentPage,
    10
  );

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1 py-8 sm:py-12">
        <Container>
          <Breadcrumb currentLabel="Search" />

          <header className="border-b-2 border-foreground pb-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
              Search &amp; Discovery
            </p>
            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-4">
              <h1 className="font-editorial text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                {query ? (
                  <>Results for &ldquo;{query}&rdquo;</>
                ) : (
                  "Search Dakshin Cinema"
                )}
              </h1>
              {query.length >= 2 && !error && (
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-secondary">
                  {meta.total} {meta.total === 1 ? "Result" : "Results"}
                </p>
              )}
            </div>

            <div className="mt-5 max-w-2xl">
              <SearchBox key={query} initialQuery={query} />
            </div>
          </header>

          <div className="mt-8 sm:mt-10">
            {error ? (
              <div>
                <ErrorState
                  statusCode={error.status}
                  title="Unable to complete search"
                  description={error.message}
                />
                <div className="mt-6 flex justify-center">
                  <Link
                    href={`/search?q=${encodeURIComponent(query)}`}
                    className="inline-flex h-10 items-center justify-center rounded-xs bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-accent hover:text-white"
                  >
                    Retry Search
                  </Link>
                </div>
              </div>
            ) : query.length < 2 ? (
              <EmptyState
                title="Start your search"
                description="Enter at least 2 characters to search published articles by headline, content, tags, SEO keywords, or cinema industry."
              />
            ) : articles.length === 0 ? (
              <EmptyState
                title={`No articles found for "${query}"`}
                description="Try another keyword, actor name, film title, or explore one of our cinema sections from the navigation menu."
              />
            ) : (
              <div className="space-y-10">
                <NewsGrid articles={articles} columns={3} />

                <Pagination
                  basePath="/search"
                  currentPage={meta.page}
                  totalPages={meta.totalPages}
                  queryParams={{ q: query }}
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
