import crypto from "node:crypto";

export type RevalidationEntityType =
  | "news"
  | "movie"
  | "celebrity"
  | "category"
  | "all";

export interface RevalidationPayload {
  type: RevalidationEntityType;
  slug?: string;
  oldSlug?: string;
  categorySlug?: string;
  oldCategorySlug?: string;
  relatedMovieSlugs?: string[];
  relatedCelebritySlugs?: string[];
}

const VALID_TYPES = new Set<RevalidationEntityType>([
  "news",
  "movie",
  "celebrity",
  "category",
  "all",
]);

function normalizeSlug(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const cleaned = value.trim().toLowerCase().replace(/^\/+|\/+$/g, "");
  if (!cleaned || cleaned.length > 240 || !/^[a-z0-9-]+$/.test(cleaned)) {
    return undefined;
  }
  return cleaned;
}

function normalizeSlugArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map(normalizeSlug)
    .filter((item): item is string => Boolean(item));
}

export function verifyRevalidationSecret(
  providedSecret: string | null | undefined,
  configuredSecret: string | undefined = process.env.REVALIDATION_SECRET
): boolean {
  if (!configuredSecret || !providedSecret) {
    return false;
  }

  const expectedBuf = Buffer.from(configuredSecret, "utf8");
  const providedBuf = Buffer.from(providedSecret, "utf8");
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

export function parseRevalidationPayload(
  raw: unknown
): RevalidationPayload | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const data = raw as Record<string, unknown>;
  const type = data.type;
  if (
    typeof type !== "string" ||
    !VALID_TYPES.has(type as RevalidationEntityType)
  ) {
    return null;
  }

  return {
    type: type as RevalidationEntityType,
    slug: normalizeSlug(data.slug),
    oldSlug: normalizeSlug(data.oldSlug),
    categorySlug: normalizeSlug(data.categorySlug),
    oldCategorySlug: normalizeSlug(data.oldCategorySlug),
    relatedMovieSlugs: normalizeSlugArray(data.relatedMovieSlugs),
    relatedCelebritySlugs: normalizeSlugArray(data.relatedCelebritySlugs),
  };
}

export function collectRevalidationTargets(payload: RevalidationPayload): {
  paths: string[];
  tags: string[];
} {
  const paths = new Set<string>([
    "/",
    "/sitemap.xml",
    "/news-sitemap.xml",
    "/feed.xml",
  ]);
  const tags = new Set<string>();

  if (payload.type === "news" || payload.type === "all") {
    tags.add("public-news");
    if (payload.slug) {
      paths.add(`/news/${payload.slug}`);
      tags.add(`news:${payload.slug}`);
    }
    if (payload.oldSlug) {
      paths.add(`/news/${payload.oldSlug}`);
      tags.add(`news:${payload.oldSlug}`);
    }
    if (payload.categorySlug) {
      paths.add(`/category/${payload.categorySlug}`);
    }
    if (payload.oldCategorySlug) {
      paths.add(`/category/${payload.oldCategorySlug}`);
    }
    for (const movieSlug of payload.relatedMovieSlugs || []) {
      paths.add(`/movie/${movieSlug}`);
      tags.add(`movie:${movieSlug}`);
    }
    for (const celebSlug of payload.relatedCelebritySlugs || []) {
      paths.add(`/celebrity/${celebSlug}`);
      tags.add(`celebrity:${celebSlug}`);
    }
  }

  if (payload.type === "movie" || payload.type === "all") {
    paths.add("/movies");
    tags.add("public-movies");
    if (payload.slug) {
      paths.add(`/movie/${payload.slug}`);
      tags.add(`movie:${payload.slug}`);
    }
    if (payload.oldSlug) {
      paths.add(`/movie/${payload.oldSlug}`);
      tags.add(`movie:${payload.oldSlug}`);
    }
  }

  if (payload.type === "celebrity" || payload.type === "all") {
    paths.add("/celebrities");
    tags.add("public-celebrities");
    if (payload.slug) {
      paths.add(`/celebrity/${payload.slug}`);
      tags.add(`celebrity:${payload.slug}`);
    }
    if (payload.oldSlug) {
      paths.add(`/celebrity/${payload.oldSlug}`);
      tags.add(`celebrity:${payload.oldSlug}`);
    }
  }

  if (payload.type === "category" || payload.type === "all") {
    tags.add("public-categories");
    tags.add("public-news");
    if (payload.slug) {
      paths.add(`/category/${payload.slug}`);
    }
    if (payload.oldSlug) {
      paths.add(`/category/${payload.oldSlug}`);
    }
  }

  return {
    paths: Array.from(paths),
    tags: Array.from(tags),
  };
}
