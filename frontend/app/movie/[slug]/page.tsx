import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Calendar,
  Clock,
  ExternalLink,
  Film,
  Globe,
  Play,
  Star,
  User,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/ui/Container";
import { Divider } from "@/components/ui/Divider";
import { ErrorState } from "@/components/ui/ErrorState";
import { NewsGrid } from "@/components/news/NewsGrid";
import { SectionHeading } from "@/components/news/SectionHeading";
import { MovieCard } from "@/components/cinema/MovieCard";
import { ApiClientError, fetchPublicMovieBySlug } from "@/lib/api";
import { safeSerializeJsonLd } from "@/lib/articleSeo";
import { buildMovieJsonLd, buildMovieMetadata } from "@/lib/cinemaSeo";
import { formatEditorialDate } from "@/lib/utils";
import type { PublicMovie } from "@/types";

interface MovieDetailProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: MovieDetailProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const movie = await fetchPublicMovieBySlug(slug);
    if (!movie) {
      return {
        title: "Movie Not Found",
        robots: { index: false, follow: false },
      };
    }
    return buildMovieMetadata(movie);
  } catch {
    return {
      title: "Movie Unavailable",
      robots: { index: false, follow: false },
    };
  }
}

export default async function MovieDetailPage({ params }: MovieDetailProps) {
  const { slug } = await params;

  let movie: PublicMovie | null = null;
  let fetchError: ApiClientError | null = null;

  try {
    movie = await fetchPublicMovieBySlug(slug);
  } catch (error) {
    fetchError =
      error instanceof ApiClientError
        ? error
        : new ApiClientError("Unable to load movie details", 500);
  }

  if (fetchError) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1 py-12">
          <Container>
            <ErrorState
              statusCode={fetchError.status}
              title="Unable to load movie"
              description={fetchError.message}
            />
          </Container>
        </main>
        <Footer />
      </div>
    );
  }

  if (!movie) {
    notFound();
  }

  const { movieSchema, breadcrumbSchema } = buildMovieJsonLd(movie);
  const validRating =
    movie.rating &&
    movie.rating.value !== null &&
    movie.rating.value !== undefined &&
    movie.rating.sourceType !== "None"
      ? movie.rating
      : null;

  const sortedCast = [...movie.cast].sort((a, b) => a.castOrder - b.castOrder);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeSerializeJsonLd(movieSchema),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeSerializeJsonLd(breadcrumbSchema),
        }}
      />

      <main className="flex-1 py-8 sm:py-12">
        <Container>
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="mb-6">
            <ol className="flex flex-wrap items-center gap-1.5 text-xs text-secondary">
              <li>
                <Link href="/" className="font-medium hover:text-accent">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link href="/movies" className="font-medium hover:text-accent">
                  Movies
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="font-medium text-foreground">
                {movie.title}
              </li>
            </ol>
          </nav>

          {/* Movie Header */}
          <section className="border border-border bg-surface overflow-hidden">
            {movie.backdropImage?.url && (
              <div className="relative aspect-[21/9] w-full overflow-hidden border-b border-border bg-muted">
                <Image
                  src={movie.backdropImage.url}
                  alt={movie.backdropImage.alt || movie.title}
                  fill
                  priority
                  fetchPriority="high"
                  sizes="(max-width: 1280px) 100vw, 1280px"
                  className="object-cover"
                />
              </div>
            )}

            <div className="p-4 sm:p-6 lg:p-8 grid grid-cols-1 gap-6 md:gap-8 md:grid-cols-12">
              <div className="md:col-span-4 lg:col-span-3">
                <div className="relative mx-auto aspect-[2/3] w-full max-w-[200px] overflow-hidden border border-border bg-muted sm:max-w-[240px] md:max-w-none">
                  {movie.posterImage?.url ? (
                    <Image
                      src={movie.posterImage.url}
                      alt={movie.posterImage.alt || movie.title}
                      fill
                      priority={!movie.backdropImage?.url}
                      fetchPriority={
                        !movie.backdropImage?.url ? "high" : undefined
                      }
                      sizes="(max-width: 768px) 240px, 300px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-muted">
                      <Film className="h-10 w-10 text-secondary/70" aria-hidden="true" />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col md:col-span-8 lg:col-span-9">
                <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.16em]">
                  <span className="text-accent">{movie.language}</span>
                  <span className="text-border-strong" aria-hidden="true">
                    /
                  </span>
                  <span className="text-secondary">{movie.movieStatus}</span>
                  {movie.certification && (
                    <>
                      <span className="text-border-strong" aria-hidden="true">
                        /
                      </span>
                      <span className="border border-border px-2 py-0.5 text-[11px] text-foreground">
                        {movie.certification}
                      </span>
                    </>
                  )}
                </div>

                <h1 className="mt-2 font-editorial text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                  {movie.title}
                </h1>

                {movie.genres.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {movie.genres.map((genre) => (
                      <Link
                        key={genre}
                        href={`/movies?genre=${encodeURIComponent(genre)}`}
                        className="border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-foreground hover:text-accent"
                      >
                        {genre}
                      </Link>
                    ))}
                  </div>
                )}

                {validRating && (
                  <div className="mt-4 inline-flex w-fit items-center gap-2 border border-border-strong bg-muted/60 px-3.5 py-2 text-xs">
                    <Star className="h-4 w-4 text-accent" aria-hidden="true" />
                    <span className="font-semibold uppercase tracking-wider text-foreground">
                      {validRating.sourceType} Rating:
                    </span>
                    <span className="font-bold text-accent text-sm">
                      {validRating.value} / {validRating.scale || 10}
                    </span>
                    {validRating.ratingCount !== null &&
                      validRating.ratingCount !== undefined &&
                      validRating.ratingCount > 0 && (
                        <span className="text-secondary">
                          ({validRating.ratingCount})
                        </span>
                      )}
                  </div>
                )}

                {movie.shortDescription && (
                  <p className="mt-4 text-base leading-relaxed text-secondary">
                    {movie.shortDescription}
                  </p>
                )}

                {movie.fullSynopsis && (
                  <div className="mt-4 space-y-2">
                    <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-foreground">
                      Synopsis
                    </h2>
                    <p className="text-sm leading-relaxed text-foreground whitespace-pre-line">
                      {movie.fullSynopsis}
                    </p>
                  </div>
                )}

                <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-border pt-5 text-xs sm:grid-cols-3 lg:grid-cols-4">
                  {movie.releaseDate && (
                    <div>
                      <dt className="flex items-center gap-1 uppercase tracking-wider text-secondary">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        Release Date
                      </dt>
                      <dd className="mt-1 font-medium text-foreground">
                        {formatEditorialDate(movie.releaseDate)}
                      </dd>
                    </div>
                  )}
                  {movie.runtimeMinutes && (
                    <div>
                      <dt className="flex items-center gap-1 uppercase tracking-wider text-secondary">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        Runtime
                      </dt>
                      <dd className="mt-1 font-medium text-foreground">
                        {movie.runtimeMinutes} mins
                      </dd>
                    </div>
                  )}
                  {movie.productionHouse && (
                    <div className="col-span-2">
                      <dt className="uppercase tracking-wider text-secondary">
                        Production House
                      </dt>
                      <dd className="mt-1 font-medium text-foreground">
                        {movie.productionHouse}
                      </dd>
                    </div>
                  )}
                </dl>

                {(movie.trailerUrl || movie.officialWebsite) && (
                  <div className="mt-5 flex flex-wrap gap-3 border-t border-border pt-4">
                    {movie.trailerUrl && (
                      <a
                        href={movie.trailerUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-10 items-center gap-2 bg-foreground px-4 text-xs font-semibold uppercase tracking-[0.14em] text-background transition-colors hover:bg-accent hover:text-white"
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Watch Trailer</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                    {movie.officialWebsite && (
                      <a
                        href={movie.officialWebsite}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-10 items-center gap-2 border border-border-strong px-4 text-xs font-semibold uppercase tracking-[0.14em] text-foreground transition-colors hover:border-foreground hover:text-accent"
                      >
                        <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Official Website</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Cast & Crew */}
          {(sortedCast.length > 0 || movie.crew.length > 0) && (
            <>
              <Divider className="my-10 sm:my-12" />
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                {sortedCast.length > 0 && (
                  <section
                    aria-labelledby="movie-cast-heading"
                    className="lg:col-span-7"
                  >
                    <SectionHeading
                      id="movie-cast-heading"
                      eyebrow="Starring"
                      title="Cast"
                    />
                    <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {sortedCast.map((member, idx) => (
                        <Link
                          key={`${member.celebrity.id}-${idx}`}
                          href={`/celebrity/${member.celebrity.slug}`}
                          className="group flex items-center gap-3.5 border border-border bg-surface p-3.5 transition-colors hover:border-border-strong"
                        >
                          <div className="relative h-16 w-14 shrink-0 overflow-hidden border border-border bg-muted">
                            {member.celebrity.profileImage?.url ? (
                              <Image
                                src={member.celebrity.profileImage.url}
                                alt={
                                  member.celebrity.profileImage.alt ||
                                  member.celebrity.displayName
                                }
                                fill
                                loading="lazy"
                                sizes="56px"
                                className="object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center">
                                <User
                                  className="h-4 w-4 text-secondary/70"
                                  aria-hidden="true"
                                />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-editorial text-base font-bold text-foreground group-hover:text-accent truncate">
                              {member.celebrity.displayName}
                            </p>
                            {member.characterName && (
                              <p className="text-xs text-secondary truncate">
                                as {member.characterName}
                              </p>
                            )}
                            <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                              {member.roleType}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </section>
                )}

                {movie.crew.length > 0 && (
                  <section
                    aria-labelledby="movie-crew-heading"
                    className="lg:col-span-5"
                  >
                    <SectionHeading
                      id="movie-crew-heading"
                      eyebrow="Filmmakers"
                      title="Crew"
                    />
                    <ul className="mt-6 divide-y divide-border border border-border bg-surface px-5">
                      {movie.crew.map((member, idx) => (
                        <li
                          key={`${member.celebrity.id}-${idx}`}
                          className="flex items-center justify-between gap-4 py-3.5"
                        >
                          <Link
                            href={`/celebrity/${member.celebrity.slug}`}
                            className="font-editorial text-base font-bold text-foreground hover:text-accent"
                          >
                            {member.celebrity.displayName}
                          </Link>
                          <span className="text-xs font-medium uppercase tracking-wider text-secondary">
                            {member.department}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            </>
          )}

          {/* Gallery */}
          {movie.gallery.length > 0 && (
            <>
              <Divider className="my-10 sm:my-12" />
              <section aria-labelledby="movie-gallery-heading">
                <SectionHeading
                  id="movie-gallery-heading"
                  eyebrow="Stills"
                  title="Photo Gallery"
                />
                <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  {movie.gallery.map((photo, idx) => (
                    <figure
                      key={`${photo.url}-${idx}`}
                      className="border border-border bg-surface"
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                        <Image
                          src={photo.url}
                          alt={photo.alt || movie.title}
                          fill
                          loading="lazy"
                          sizes="(max-width: 768px) 50vw, 25vw"
                          className="object-cover"
                        />
                      </div>
                      {photo.caption && (
                        <figcaption className="p-2.5 text-xs text-secondary">
                          {photo.caption}
                        </figcaption>
                      )}
                    </figure>
                  ))}
                </div>
              </section>
            </>
          )}

          {/* Related News */}
          {movie.relatedNews.length > 0 && (
            <>
              <Divider className="my-10 sm:my-12" />
              <section aria-labelledby="movie-news-heading">
                <SectionHeading
                  id="movie-news-heading"
                  eyebrow="Coverage"
                  title={`Latest News on ${movie.title}`}
                />
                <NewsGrid
                  articles={movie.relatedNews}
                  columns={3}
                  className="mt-6"
                />
              </section>
            </>
          )}

          {/* Related Movies */}
          {movie.relatedMovies.length > 0 && (
            <>
              <Divider className="my-10 sm:my-12" />
              <section aria-labelledby="movie-related-heading">
                <SectionHeading
                  id="movie-related-heading"
                  eyebrow="More Cinema"
                  title="Related Movies"
                  actionLabel="View All Movies"
                  actionHref="/movies"
                />
                <div className="mt-6 grid grid-cols-2 gap-5 md:grid-cols-4">
                  {movie.relatedMovies.map((rel) => (
                    <MovieCard key={rel.id} movie={rel} />
                  ))}
                </div>
              </section>
            </>
          )}
        </Container>
      </main>

      <Footer />
    </div>
  );
}
