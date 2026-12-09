import type { Metadata } from "next";
import { getSiteUrl, siteConfig } from "../config/site";
import type { PublicCelebrity, PublicMovie } from "../types";

function resolveTrustedCanonical(
  candidate: string | undefined,
  fallbackPath: string
): string {
  const base = getSiteUrl();
  const fallback = `${base}${fallbackPath}`;

  if (!candidate) return fallback;

  try {
    const parsed = new URL(candidate);
    const siteParsed = new URL(base);
    if (
      !["http:", "https:"].includes(parsed.protocol) ||
      parsed.host !== siteParsed.host
    ) {
      return fallback;
    }
    return parsed.toString().replace(/\/+$/, "");
  } catch {
    return fallback;
  }
}

export function resolveCelebrityUrl(celebrity: PublicCelebrity): string {
  return resolveTrustedCanonical(
    celebrity.seo?.canonicalUrl,
    `/celebrity/${celebrity.slug}`
  );
}

export function resolveMovieUrl(movie: PublicMovie): string {
  return resolveTrustedCanonical(
    movie.seo?.canonicalUrl,
    `/movie/${movie.slug}`
  );
}

export function buildCelebrityMetadata(celebrity: PublicCelebrity): Metadata {
  const title =
    celebrity.seo?.metaTitle?.trim() ||
    `${celebrity.displayName} — Biography, Movies & News`;
  const description =
    celebrity.seo?.metaDescription?.trim() ||
    celebrity.shortBiography.slice(0, 160);
  const canonicalUrl = resolveCelebrityUrl(celebrity);

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    robots: { index: true, follow: true },
    openGraph: {
      type: "profile",
      locale: siteConfig.locale,
      url: canonicalUrl,
      siteName: siteConfig.name,
      title,
      description,
      images: celebrity.profileImage?.url
        ? [
            {
              url: celebrity.profileImage.url,
              alt: celebrity.profileImage.alt || celebrity.displayName,
            },
          ]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      creator: siteConfig.twitterHandle,
      images: celebrity.profileImage?.url
        ? [celebrity.profileImage.url]
        : undefined,
    },
  };
}

export function buildCelebrityJsonLd(celebrity: PublicCelebrity) {
  const canonicalUrl = resolveCelebrityUrl(celebrity);
  const baseUrl = getSiteUrl();

  const sameAs = Object.values(celebrity.socialLinks || {}).filter(
    (v): v is string => Boolean(v && v.trim())
  );

  const personSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: celebrity.displayName,
    alternateName:
      celebrity.fullName !== celebrity.displayName
        ? celebrity.fullName
        : undefined,
    description: celebrity.shortBiography,
    url: canonicalUrl,
    jobTitle: celebrity.professions,
  };

  if (celebrity.profileImage?.url) {
    personSchema.image = celebrity.profileImage.url;
  }
  if (celebrity.dateOfBirth) {
    personSchema.birthDate = celebrity.dateOfBirth.slice(0, 10);
  }
  if (celebrity.birthplace) {
    personSchema.birthPlace = {
      "@type": "Place",
      name: celebrity.birthplace,
    };
  }
  if (celebrity.nationality) {
    personSchema.nationality = celebrity.nationality;
  }
  if (sameAs.length > 0) {
    personSchema.sameAs = sameAs;
  }

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
      {
        "@type": "ListItem",
        position: 2,
        name: "Celebrities",
        item: `${baseUrl}/celebrities`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: celebrity.displayName,
        item: canonicalUrl,
      },
    ],
  };

  return { personSchema, breadcrumbSchema };
}

export function buildMovieMetadata(movie: PublicMovie): Metadata {
  const title =
    movie.seo?.metaTitle?.trim() ||
    `${movie.title} (${movie.language}) — Cast, Release Date & Updates`;
  const description =
    movie.seo?.metaDescription?.trim() ||
    movie.shortDescription ||
    `${movie.title} ${movie.language} movie details, cast, crew, and latest updates on ${siteConfig.name}.`;
  const canonicalUrl = resolveMovieUrl(movie);
  const ogImage = movie.backdropImage?.url || movie.posterImage?.url;

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    robots: { index: true, follow: true },
    openGraph: {
      type: "video.movie",
      locale: siteConfig.locale,
      url: canonicalUrl,
      siteName: siteConfig.name,
      title,
      description,
      images: ogImage ? [{ url: ogImage, alt: movie.title }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      creator: siteConfig.twitterHandle,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export function buildMovieJsonLd(movie: PublicMovie) {
  const canonicalUrl = resolveMovieUrl(movie);
  const baseUrl = getSiteUrl();

  const directors = movie.crew
    .filter((c) => c.department.toLowerCase() === "director")
    .map((c) => ({
      "@type": "Person",
      name: c.celebrity.displayName,
      url: `${baseUrl}/celebrity/${c.celebrity.slug}`,
    }));

  const actors = movie.cast.slice(0, 10).map((c) => ({
    "@type": "Person",
    name: c.celebrity.displayName,
    url: `${baseUrl}/celebrity/${c.celebrity.slug}`,
  }));

  const movieSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Movie",
    name: movie.title,
    description: movie.shortDescription || movie.fullSynopsis || undefined,
    url: canonicalUrl,
    inLanguage: movie.language,
    genre: movie.genres.length > 0 ? movie.genres : undefined,
  };

  if (movie.posterImage?.url) {
    movieSchema.image = movie.posterImage.url;
  }
  if (movie.releaseDate) {
    movieSchema.datePublished = movie.releaseDate.slice(0, 10);
  }
  if (movie.runtimeMinutes) {
    movieSchema.duration = `PT${movie.runtimeMinutes}M`;
  }
  if (directors.length > 0) {
    movieSchema.director = directors;
  }
  if (actors.length > 0) {
    movieSchema.actor = actors;
  }
  if (movie.productionHouse) {
    movieSchema.productionCompany = {
      "@type": "Organization",
      name: movie.productionHouse,
    };
  }

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
      {
        "@type": "ListItem",
        position: 2,
        name: "Movies",
        item: `${baseUrl}/movies`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: movie.title,
        item: canonicalUrl,
      },
    ],
  };

  return { movieSchema, breadcrumbSchema };
}

export function buildCelebritiesListingMetadata(
  page = 1,
  q?: string
): Metadata {
  const baseUrl = getSiteUrl();
  const title =
    page > 1
      ? `Celebrities — Page ${page}`
      : "South Indian & Bollywood Celebrities";
  const description =
    "Explore actors, actresses, directors, music directors, and filmmakers across Telugu, Tamil, Malayalam, Kannada, and Bollywood cinema.";

  return {
    title,
    description,
    alternates: {
      canonical: page > 1 ? `${baseUrl}/celebrities?page=${page}` : `${baseUrl}/celebrities`,
    },
    robots: q ? { index: false, follow: true } : { index: true, follow: true },
  };
}

export function buildMoviesListingMetadata(page = 1, q?: string): Metadata {
  const baseUrl = getSiteUrl();
  const title =
    page > 1
      ? `Movies Database — Page ${page}`
      : "Indian Cinema Movies Database";
  const description =
    "Browse upcoming and released Telugu, Tamil, Malayalam, Kannada, and Bollywood movies with cast, crew, trailers, and news.";

  return {
    title,
    description,
    alternates: {
      canonical: page > 1 ? `${baseUrl}/movies?page=${page}` : `${baseUrl}/movies`,
    },
    robots: q ? { index: false, follow: true } : { index: true, follow: true },
  };
}
