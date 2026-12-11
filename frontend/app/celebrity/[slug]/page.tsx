import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, ExternalLink, Film, MapPin, Star, User } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/ui/Container";
import { Divider } from "@/components/ui/Divider";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { NewsGrid } from "@/components/news/NewsGrid";
import { SectionHeading } from "@/components/news/SectionHeading";
import { ApiClientError, fetchPublicCelebrityBySlug } from "@/lib/api";
import { safeSerializeJsonLd } from "@/lib/articleSeo";
import {
  buildCelebrityJsonLd,
  buildCelebrityMetadata,
} from "@/lib/cinemaSeo";
import { formatEditorialDate } from "@/lib/utils";
import type { PublicCelebrity } from "@/types";

interface CelebrityDetailProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: CelebrityDetailProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const celebrity = await fetchPublicCelebrityBySlug(slug);
    if (!celebrity) {
      return {
        title: "Celebrity Not Found",
        robots: { index: false, follow: false },
      };
    }
    return buildCelebrityMetadata(celebrity);
  } catch {
    return {
      title: "Celebrity Unavailable",
      robots: { index: false, follow: false },
    };
  }
}

export default async function CelebrityDetailPage({
  params,
}: CelebrityDetailProps) {
  const { slug } = await params;

  let celebrity: PublicCelebrity | null = null;
  let fetchError: ApiClientError | null = null;

  try {
    celebrity = await fetchPublicCelebrityBySlug(slug);
  } catch (error) {
    fetchError =
      error instanceof ApiClientError
        ? error
        : new ApiClientError("Unable to load celebrity profile", 500);
  }

  if (fetchError) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1 py-12">
          <Container>
            <ErrorState
              statusCode={fetchError.status}
              title="Unable to load celebrity profile"
              description={fetchError.message}
            />
          </Container>
        </main>
        <Footer />
      </div>
    );
  }

  if (!celebrity) {
    notFound();
  }

  const { personSchema, breadcrumbSchema } = buildCelebrityJsonLd(celebrity);
  const socialEntries = Object.entries(celebrity.socialLinks || {}).filter(
    ([, url]) => Boolean(url && url.trim())
  );

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeSerializeJsonLd(personSchema),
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
                <Link
                  href="/celebrities"
                  className="font-medium hover:text-accent"
                >
                  Celebrities
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="font-medium text-foreground">
                {celebrity.displayName}
              </li>
            </ol>
          </nav>

          {/* Editorial Profile Header */}
          <section className="border border-border bg-surface p-4 sm:p-6 lg:p-8">
            <div className="grid grid-cols-1 gap-6 md:gap-8 md:grid-cols-12">
              <div className="md:col-span-4 lg:col-span-3">
                <div className="relative mx-auto aspect-[3/4] w-full max-w-[220px] overflow-hidden border border-border bg-muted sm:max-w-[260px] md:max-w-none">
                  {celebrity.profileImage?.url ? (
                    <Image
                      src={celebrity.profileImage.url}
                      alt={
                        celebrity.profileImage.alt || celebrity.displayName
                      }
                      fill
                      priority
                      fetchPriority="high"
                      sizes="(max-width: 768px) 260px, 300px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-muted">
                      <User className="h-10 w-10 text-secondary/70" aria-hidden="true" />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col md:col-span-8 lg:col-span-9">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
                    {celebrity.professions.join(" • ")}
                  </span>
                  {celebrity.isFeatured && (
                    <span className="inline-flex items-center gap-1 bg-accent px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white">
                      <Star className="h-2.5 w-2.5" aria-hidden="true" />
                      Featured
                    </span>
                  )}
                </div>

                <h1 className="mt-2 font-editorial text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                  {celebrity.displayName}
                </h1>
                {celebrity.fullName !== celebrity.displayName && (
                  <p className="mt-1 text-sm text-secondary">
                    {celebrity.fullName}
                  </p>
                )}

                <p className="mt-4 text-base leading-relaxed text-foreground whitespace-pre-line">
                  {celebrity.shortBiography}
                </p>

                {/* Key Metadata */}
                <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-border pt-5 text-xs sm:grid-cols-3 lg:grid-cols-4">
                  {celebrity.dateOfBirth && (
                    <div>
                      <dt className="flex items-center gap-1 uppercase tracking-wider text-secondary">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        Born
                      </dt>
                      <dd className="mt-1 font-medium text-foreground">
                        {formatEditorialDate(celebrity.dateOfBirth)}
                      </dd>
                    </div>
                  )}
                  {celebrity.birthplace && (
                    <div>
                      <dt className="flex items-center gap-1 uppercase tracking-wider text-secondary">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        Birthplace
                      </dt>
                      <dd className="mt-1 font-medium text-foreground">
                        {celebrity.birthplace}
                      </dd>
                    </div>
                  )}
                  {celebrity.nationality && (
                    <div>
                      <dt className="uppercase tracking-wider text-secondary">
                        Nationality
                      </dt>
                      <dd className="mt-1 font-medium text-foreground">
                        {celebrity.nationality}
                      </dd>
                    </div>
                  )}
                  {celebrity.height && (
                    <div>
                      <dt className="uppercase tracking-wider text-secondary">
                        Height
                      </dt>
                      <dd className="mt-1 font-medium text-foreground">
                        {celebrity.height}
                      </dd>
                    </div>
                  )}
                  {celebrity.debutMovie && (
                    <div className="col-span-2">
                      <dt className="uppercase tracking-wider text-secondary">
                        Debut
                      </dt>
                      <dd className="mt-1 font-medium text-foreground">
                        {celebrity.debutMovie}
                        {celebrity.debutYear ? ` (${celebrity.debutYear})` : ""}
                      </dd>
                    </div>
                  )}
                </dl>

                {socialEntries.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-3 border-t border-border pt-4">
                    {socialEntries.map(([platform, url]) => (
                      <a
                        key={platform}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 border border-border bg-background px-3 py-1.5 text-xs font-medium capitalize text-foreground transition-colors hover:border-foreground hover:text-accent"
                      >
                        <span>{platform}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Photo Gallery */}
          {celebrity.gallery.length > 0 && (
            <>
              <Divider className="my-10 sm:my-12" />
              <section aria-labelledby="celebrity-gallery-heading">
                <SectionHeading
                  id="celebrity-gallery-heading"
                  eyebrow="Photos"
                  title="Gallery"
                />
                <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  {celebrity.gallery.map((photo, idx) => (
                    <figure
                      key={`${photo.url}-${idx}`}
                      className="border border-border bg-surface"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
                        <Image
                          src={photo.url}
                          alt={photo.alt || celebrity.displayName}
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

          <Divider className="my-10 sm:my-12" />

          {/* Filmography */}
          <section aria-labelledby="celebrity-filmography-heading">
            <SectionHeading
              id="celebrity-filmography-heading"
              eyebrow="Credits"
              title="Filmography"
            />
            {celebrity.filmography.length > 0 ? (
              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {celebrity.filmography.map((movie) => {
                  const year = movie.releaseDate
                    ? new Date(movie.releaseDate).getFullYear()
                    : null;
                  const roleLabel =
                    movie.characterName ||
                    (movie.crewRoles && movie.crewRoles.length > 0
                      ? movie.crewRoles.join(", ")
                      : movie.roleType || "");

                  return (
                    <Link
                      key={movie.id}
                      href={`/movie/${movie.slug}`}
                      className="group flex items-start gap-4 border border-border bg-surface p-4 transition-colors hover:border-border-strong"
                    >
                      <div className="relative h-24 w-16 shrink-0 overflow-hidden border border-border bg-muted">
                        {movie.posterImage?.url ? (
                          <Image
                            src={movie.posterImage.url}
                            alt={movie.posterImage.alt || movie.title}
                            fill
                            loading="lazy"
                            sizes="64px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <Film
                              className="h-4 w-4 text-secondary/70"
                              aria-hidden="true"
                            />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
                          {movie.language} &bull; {movie.movieStatus}
                        </p>
                        <h3 className="mt-1 font-editorial text-lg font-bold leading-snug text-foreground group-hover:text-accent">
                          {movie.title}
                          {year && !Number.isNaN(year) ? ` (${year})` : ""}
                        </h3>
                        {roleLabel && (
                          <p className="mt-1 text-xs text-secondary">
                            {roleLabel}
                          </p>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                className="mt-6"
                title="No published filmography yet"
                description={`Published movies featuring ${celebrity.displayName} will appear here once added.`}
              />
            )}
          </section>

          {/* Related News */}
          {celebrity.relatedNews.length > 0 && (
            <>
              <Divider className="my-10 sm:my-12" />
              <section aria-labelledby="celebrity-news-heading">
                <SectionHeading
                  id="celebrity-news-heading"
                  eyebrow="Coverage"
                  title={`Latest News on ${celebrity.displayName}`}
                />
                <NewsGrid
                  articles={celebrity.relatedNews}
                  columns={3}
                  className="mt-6"
                />
              </section>
            </>
          )}
        </Container>
      </main>

      <Footer />
    </div>
  );
}
