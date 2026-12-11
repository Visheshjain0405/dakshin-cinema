import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Pagination } from "@/components/ui/Pagination";
import { Breadcrumb } from "@/components/news/Breadcrumb";
import { MovieCard } from "@/components/cinema/MovieCard";
import {
  ApiClientError,
  fetchPublicMoviesPaginated,
  normalizeSearchQuery,
} from "@/lib/api";
import { buildMoviesListingMetadata } from "@/lib/cinemaSeo";

const LANGUAGES = ["Telugu", "Tamil", "Malayalam", "Kannada", "Hindi", "English"];
const STATUSES = ["Upcoming", "Released", "Postponed", "Cancelled"];

interface MoviesPageProps {
  searchParams: Promise<{
    page?: string;
    q?: string;
    language?: string;
    movieStatus?: string;
    genre?: string;
  }>;
}

function parsePage(raw?: string): number {
  const n = Number.parseInt(raw || "1", 10);
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

export async function generateMetadata({
  searchParams,
}: MoviesPageProps): Promise<Metadata> {
  const { page, q } = await searchParams;
  return buildMoviesListingMetadata(parsePage(page), normalizeSearchQuery(q));
}

export default async function MoviesPage({ searchParams }: MoviesPageProps) {
  const {
    page: pageParam,
    q: rawQ,
    language: rawLang,
    movieStatus: rawStatus,
    genre: rawGenre,
  } = await searchParams;

  const page = parsePage(pageParam);
  const q = normalizeSearchQuery(rawQ);
  const language = rawLang?.trim() || "";
  const movieStatus = rawStatus?.trim() || "";
  const genre = rawGenre?.trim() || "";

  let movies: Awaited<
    ReturnType<typeof fetchPublicMoviesPaginated>
  >["movies"] = [];
  let meta = { page, limit: 12, total: 0, totalPages: 0 };
  let error: { message: string; status: number } | null = null;

  try {
    const res = await fetchPublicMoviesPaginated({
      page,
      limit: 12,
      q,
      language,
      movieStatus,
      genre,
    });
    movies = res.movies;
    meta = res.meta;
  } catch (err) {
    error =
      err instanceof ApiClientError
        ? { message: err.message, status: err.status }
        : { message: "Unable to load movies right now.", status: 500 };
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1 py-8 sm:py-12">
        <Container>
          <Breadcrumb currentLabel="Movies" />

          <header className="border-b-2 border-foreground pb-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
              Cinema Database
            </p>
            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-4">
              <h1 className="font-editorial text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                Movies
              </h1>
              {meta.total > 0 && (
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-secondary">
                  {meta.total} {meta.total === 1 ? "Movie" : "Movies"}
                </p>
              )}
            </div>
            <p className="mt-3 max-w-3xl text-base leading-relaxed text-secondary">
              Explore upcoming and released Indian films across Telugu, Tamil,
              Malayalam, Kannada, and Hindi cinema.
            </p>

            {/* Search & Filters */}
            <form
              action="/movies"
              method="GET"
              className="mt-5 flex flex-wrap items-center gap-3"
            >
              <input
                type="search"
                name="q"
                defaultValue={q}
                placeholder="Search title or production..."
                aria-label="Search movies"
                className="h-10 w-full sm:w-auto sm:min-w-[200px] sm:flex-1 sm:max-w-xs border border-border-strong bg-surface px-3 text-sm text-foreground focus:border-foreground focus:outline-none"
              />
              <select
                name="language"
                defaultValue={language}
                aria-label="Filter by language"
                className="h-10 min-w-0 flex-1 sm:flex-none border border-border-strong bg-surface px-3 text-sm text-foreground focus:border-foreground focus:outline-none"
              >
                <option value="">All Languages</option>
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
              <select
                name="movieStatus"
                defaultValue={movieStatus}
                aria-label="Filter by release status"
                className="h-10 min-w-0 flex-1 sm:flex-none border border-border-strong bg-surface px-3 text-sm text-foreground focus:border-foreground focus:outline-none"
              >
                <option value="">All Statuses</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <input
                type="text"
                name="genre"
                defaultValue={genre}
                placeholder="Genre (e.g. Action)"
                aria-label="Filter by genre"
                className="h-10 w-40 border border-border-strong bg-surface px-3 text-sm text-foreground focus:border-foreground focus:outline-none"
              />
              <button
                type="submit"
                className="h-10 bg-foreground px-5 text-xs font-semibold uppercase tracking-[0.14em] text-background transition-colors hover:bg-accent hover:text-white cursor-pointer"
              >
                Apply
              </button>
              {(q || language || movieStatus || genre) && (
                <Link
                  href="/movies"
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
                title="Unable to load movies"
                description={error.message}
              />
            ) : movies.length === 0 ? (
              <EmptyState
                title="No published movies found"
                description="Published movie entries will appear here as soon as they are published in the CMS."
              />
            ) : (
              <div className="space-y-10">
                <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
                  {movies.map((movie) => (
                    <MovieCard key={movie.id} movie={movie} />
                  ))}
                </div>

                <Pagination
                  basePath="/movies"
                  currentPage={meta.page}
                  totalPages={meta.totalPages}
                  queryParams={{
                    q: q || undefined,
                    language: language || undefined,
                    movieStatus: movieStatus || undefined,
                    genre: genre || undefined,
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
