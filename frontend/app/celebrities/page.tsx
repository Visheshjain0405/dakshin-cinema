import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Pagination } from "@/components/ui/Pagination";
import { Breadcrumb } from "@/components/news/Breadcrumb";
import { CelebrityCard } from "@/components/cinema/CelebrityCard";
import {
  ApiClientError,
  fetchPublicCelebritiesPaginated,
  normalizeSearchQuery,
} from "@/lib/api";
import { buildCelebritiesListingMetadata } from "@/lib/cinemaSeo";

const PROFESSIONS = [
  "Actor",
  "Actress",
  "Director",
  "Producer",
  "Writer",
  "Music Director",
  "Cinematographer",
  "Editor",
];

interface CelebritiesPageProps {
  searchParams: Promise<{ page?: string; q?: string; profession?: string }>;
}

function parsePage(raw?: string): number {
  const n = Number.parseInt(raw || "1", 10);
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

export async function generateMetadata({
  searchParams,
}: CelebritiesPageProps): Promise<Metadata> {
  const { page, q } = await searchParams;
  return buildCelebritiesListingMetadata(parsePage(page), normalizeSearchQuery(q));
}

export default async function CelebritiesPage({
  searchParams,
}: CelebritiesPageProps) {
  const { page: pageParam, q: rawQ, profession: rawProf } = await searchParams;
  const page = parsePage(pageParam);
  const q = normalizeSearchQuery(rawQ);
  const profession = rawProf?.trim() || "";

  let celebrities: Awaited<
    ReturnType<typeof fetchPublicCelebritiesPaginated>
  >["celebrities"] = [];
  let meta = { page, limit: 12, total: 0, totalPages: 0 };
  let error: { message: string; status: number } | null = null;

  try {
    const res = await fetchPublicCelebritiesPaginated({
      page,
      limit: 12,
      q,
      profession,
    });
    celebrities = res.celebrities;
    meta = res.meta;
  } catch (err) {
    error =
      err instanceof ApiClientError
        ? { message: err.message, status: err.status }
        : { message: "Unable to load celebrities right now.", status: 500 };
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1 py-8 sm:py-12">
        <Container>
          <Breadcrumb currentLabel="Celebrities" />

          <header className="border-b-2 border-foreground pb-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
              Cinema Database
            </p>
            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-4">
              <h1 className="font-editorial text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                Celebrities
              </h1>
              {meta.total > 0 && (
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-secondary">
                  {meta.total} {meta.total === 1 ? "Profile" : "Profiles"}
                </p>
              )}
            </div>
            <p className="mt-3 max-w-3xl text-base leading-relaxed text-secondary">
              Browse actors, actresses, directors, music directors, and
              technicians shaping Indian cinema.
            </p>

            {/* Search & Profession Filters */}
            <form
              action="/celebrities"
              method="GET"
              className="mt-5 flex flex-wrap items-center gap-3"
            >
              <input
                type="search"
                name="q"
                defaultValue={q}
                placeholder="Search by name or birthplace..."
                aria-label="Search celebrities"
                className="h-10 w-full sm:w-auto sm:min-w-[220px] sm:flex-1 sm:max-w-sm border border-border-strong bg-surface px-3 text-sm text-foreground focus:border-foreground focus:outline-none"
              />
              <select
                name="profession"
                defaultValue={profession}
                aria-label="Filter by profession"
                className="h-10 min-w-0 flex-1 sm:flex-none border border-border-strong bg-surface px-3 text-sm text-foreground focus:border-foreground focus:outline-none"
              >
                <option value="">All Professions</option>
                {PROFESSIONS.map((prof) => (
                  <option key={prof} value={prof}>
                    {prof}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="h-10 bg-foreground px-5 text-xs font-semibold uppercase tracking-[0.14em] text-background transition-colors hover:bg-accent hover:text-white cursor-pointer"
              >
                Apply
              </button>
              {(q || profession) && (
                <Link
                  href="/celebrities"
                  className="inline-flex h-10 items-center border border-border px-4 text-xs font-medium text-secondary hover:text-foreground"
                >
                  Reset
                </Link>
              )}
            </form>
          </header>

          <div className="mt-8 sm:mt-10">
            {error ? (
              <ErrorState
                statusCode={error.status}
                title="Unable to load celebrities"
                description={error.message}
              />
            ) : celebrities.length === 0 ? (
              <EmptyState
                title="No published celebrity profiles found"
                description="Published celebrity profiles will appear here as soon as they are published in the CMS."
              />
            ) : (
              <div className="space-y-10">
                <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
                  {celebrities.map((celebrity) => (
                    <CelebrityCard key={celebrity.id} celebrity={celebrity} />
                  ))}
                </div>

                <Pagination
                  basePath="/celebrities"
                  currentPage={meta.page}
                  totalPages={meta.totalPages}
                  queryParams={{
                    q: q || undefined,
                    profession: profession || undefined,
                  }}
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
