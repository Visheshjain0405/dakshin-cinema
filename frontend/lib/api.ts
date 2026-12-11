import { cache } from "react";
import { homepageCategoryOrder } from "../config/navigation";
import { resolveCategory, type ResolvedCategory } from "../config/categories";
import type {
  ApiErrorResponse,
  ApiSuccessResponse,
  BackendNewsArticle,
  CategorySectionData,
  CategorySummary,
  HomepageData,
  NewsArticle,
  PaginationMeta,
  PublicCelebrity,
  PublicMovie,
} from "../types";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5050/api";

export class ApiClientError extends Error {
  status: number;
  errors?: ApiErrorResponse["errors"];

  constructor(
    message: string,
    status: number,
    errors?: ApiErrorResponse["errors"]
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.errors = errors;
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined>;
  timeoutMs?: number;
  next?: NextFetchRequestConfig;
}

function buildUrl(
  endpoint: string,
  params?: ApiRequestOptions["params"]
): string {
  const normalizedBase = API_BASE_URL.replace(/\/+$/, "");
  const normalizedEndpoint = endpoint.startsWith("/")
    ? endpoint
    : `/${endpoint}`;
  const url = new URL(`${normalizedBase}${normalizedEndpoint}`);

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

export async function apiFetch<T>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<ApiSuccessResponse<T>> {
  const { body, params, timeoutMs = 10000, headers, ...fetchOptions } = options;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const requestUrl = buildUrl(endpoint, params);

  try {
    const response = await fetch(requestUrl, {
      ...fetchOptions,
      headers: {
        "Content-Type": "application/json",
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: options.signal ?? controller.signal,
    });

    const contentType = response.headers.get("content-type") || "";
    const rawText = await response.text();
    const trimmedText = rawText.trim();
    const isJson = contentType.toLowerCase().includes("application/json");

    let payload: unknown = null;
    if (trimmedText) {
      if (isJson || trimmedText.startsWith("{") || trimmedText.startsWith("[")) {
        try {
          payload = JSON.parse(trimmedText);
        } catch {
          throw new ApiClientError(
            `Invalid JSON response from ${requestUrl} (status ${response.status}, content-type: ${contentType || "unknown"})`,
            response.status || 502
          );
        }
      } else if (!response.ok) {
        throw new ApiClientError(
          `Unexpected non-JSON error response from ${requestUrl} (status ${response.status}, content-type: ${contentType || "unknown"})`,
          response.status
        );
      }
    }

    if (!response.ok) {
      const errorPayload =
        payload && typeof payload === "object"
          ? (payload as ApiErrorResponse)
          : null;
      throw new ApiClientError(
        errorPayload?.message ||
          `Request failed with status ${response.status} for ${requestUrl}`,
        response.status,
        errorPayload?.errors
      );
    }

    if (!trimmedText || !payload || typeof payload !== "object") {
      throw new ApiClientError(
        `Empty or invalid API response from ${requestUrl} (status ${response.status}, content-type: ${contentType || "none"})`,
        response.status || 502
      );
    }

    const typedPayload = payload as ApiSuccessResponse<T> | ApiErrorResponse;
    if (typedPayload.success === false) {
      throw new ApiClientError(
        typedPayload.message || `Request failed with status ${response.status}`,
        response.status,
        typedPayload.errors
      );
    }

    return typedPayload as ApiSuccessResponse<T>;
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiClientError(`Request timed out for ${requestUrl}`, 408);
    }
    throw new ApiClientError(
      error instanceof Error ? error.message : "Network request failed",
      0
    );
  } finally {
    clearTimeout(timer);
  }
}

export const publicApiEndpoints = {
  health: "/health",
  publicNews: "/public/news",
  publicCategories: "/public/categories",
  publicCelebrities: "/public/celebrities",
  publicMovies: "/public/movies",
} as const;

function estimateReadTime(wordCount?: number): string {
  if (!wordCount || wordCount <= 0) {
    return "3 min read";
  }
  const minutes = Math.max(1, Math.ceil(wordCount / 200));
  return `${minutes} min read`;
}

export function normalizeNewsArticle(
  raw: BackendNewsArticle
): NewsArticle | null {
  if (!raw || raw.status !== "published" || raw.isTrashed) {
    return null;
  }

  const imageUrl = raw.featuredImage?.url?.trim();
  const excerpt =
    raw.shortDescription?.trim() ||
    raw.seo?.metaDescription?.trim() ||
    "Read the full coverage on Dakshin Cinema.";

  return {
    id: raw._id,
    title: raw.title,
    slug: raw.slug,
    excerpt,
    content: raw.content || "",
    categoryName: raw.category?.name || "Cinema",
    categorySlug: raw.category?.slug || "cinema",
    image: imageUrl
      ? {
          url: imageUrl,
          alt: raw.featuredImage?.alt?.trim() || raw.title,
          caption: raw.featuredImage?.caption?.trim() || undefined,
          title: raw.featuredImage?.title?.trim() || undefined,
        }
      : null,
    author: raw.authorName?.trim() || "Dakshin Cinema Desk",
    publishedAt: raw.publishedAt || raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || undefined,
    readTime: estimateReadTime(raw.wordCount),
    tags: Array.isArray(raw.tags)
      ? raw.tags.map((t) => String(t).trim()).filter(Boolean)
      : [],
    canonicalUrl: raw.canonicalUrl?.trim() || undefined,
    status: "published",
    seo: raw.seo
      ? {
          metaTitle: raw.seo.metaTitle || "",
          metaDescription: raw.seo.metaDescription || "",
          focusKeyword: raw.seo.focusKeyword || "",
          secondaryKeywords: raw.seo.secondaryKeywords || [],
        }
      : undefined,
    relatedMovies: Array.isArray(raw.relatedMovies)
      ? raw.relatedMovies
          .filter((m) => m && m.slug)
          .map((m) => ({
            id: m._id,
            title: m.title,
            slug: m.slug,
            posterImage: m.posterImage?.url
              ? { url: m.posterImage.url, alt: m.posterImage.alt || m.title }
              : null,
            releaseDate: m.releaseDate || null,
            language: m.language || "",
            movieStatus: m.movieStatus || "Upcoming",
          }))
      : undefined,
    relatedCelebrities: Array.isArray(raw.relatedCelebrities)
      ? raw.relatedCelebrities
          .filter((c) => c && c.slug)
          .map((c) => ({
            id: c._id,
            displayName: c.displayName,
            fullName: c.fullName || c.displayName,
            slug: c.slug,
            profileImage: c.profileImage?.url
              ? { url: c.profileImage.url, alt: c.profileImage.alt || c.displayName }
              : null,
            professions: Array.isArray(c.professions) ? c.professions : [],
          }))
      : undefined,
  };
}

export function normalizeSearchQuery(raw?: string): string {
  if (!raw) return "";
  return raw.replace(/\s+/g, " ").trim();
}

export async function fetchPublishedNews(params?: {
  page?: number;
  limit?: number;
  category?: string;
  q?: string;
}): Promise<NewsArticle[]> {
  const { articles } = await fetchPublishedNewsPaginated(params);
  return articles;
}

export async function fetchPublishedNewsPaginated(params?: {
  page?: number;
  limit?: number;
  category?: string;
  q?: string;
  signal?: AbortSignal;
}): Promise<{ articles: NewsArticle[]; meta: PaginationMeta }> {
  const page = Math.max(1, params?.page ?? 1);
  const limit = Math.min(50, Math.max(1, params?.limit ?? 12));
  const normalizedQ = normalizeSearchQuery(params?.q);

  if (params?.q !== undefined && normalizedQ.length < 2) {
    return {
      articles: [],
      meta: { page, limit, total: 0, totalPages: 0 },
    };
  }

  const response = await apiFetch<BackendNewsArticle[]>(
    publicApiEndpoints.publicNews,
    {
      params: {
        status: "published",
        page,
        limit,
        category: params?.category,
        q: normalizedQ || undefined,
      },
      signal: params?.signal,
      next: normalizedQ
        ? { revalidate: 0 }
        : { revalidate: 60, tags: ["public-news"] },
    }
  );

  const items = Array.isArray(response.data) ? response.data : [];
  const articles = items
    .map(normalizeNewsArticle)
    .filter((item): item is NewsArticle => item !== null);

  const meta: PaginationMeta = response.meta ?? {
    page,
    limit,
    total: articles.length,
    totalPages: articles.length > 0 ? 1 : 0,
  };

  return { articles, meta };
}

export interface SearchPageData {
  query: string;
  articles: NewsArticle[];
  meta: PaginationMeta;
  error: {
    message: string;
    status: number;
  } | null;
}

export async function getSearchPageData(
  rawQuery: string,
  page = 1,
  limit = 10
): Promise<SearchPageData> {
  const query = normalizeSearchQuery(rawQuery);
  if (query.length < 2) {
    return {
      query,
      articles: [],
      meta: { page, limit, total: 0, totalPages: 0 },
      error: null,
    };
  }

  try {
    const { articles, meta } = await fetchPublishedNewsPaginated({
      q: query,
      page,
      limit,
    });

    return {
      query,
      articles,
      meta,
      error: null,
    };
  } catch (error) {
    if (error instanceof ApiClientError) {
      return {
        query,
        articles: [],
        meta: { page, limit, total: 0, totalPages: 0 },
        error: {
          message: error.message,
          status: error.status,
        },
      };
    }

    return {
      query,
      articles: [],
      meta: { page, limit, total: 0, totalPages: 0 },
      error: {
        message: "Unable to complete search at the moment.",
        status: 500,
      },
    };
  }
}

export async function fetchSearchSuggestions(
  rawQuery: string,
  signal?: AbortSignal
): Promise<NewsArticle[]> {
  const query = normalizeSearchQuery(rawQuery);
  if (query.length < 2) {
    return [];
  }

  const response = await fetch(
    `/api/search?q=${encodeURIComponent(query)}&limit=5`,
    {
      method: "GET",
      headers: { Accept: "application/json" },
      signal,
    }
  );

  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload || payload.success === false) {
    throw new ApiClientError(
      payload?.message || "Failed to load search suggestions",
      response.status
    );
  }

  return Array.isArray(payload.data) ? (payload.data as NewsArticle[]) : [];
}

export interface CategoryPageData {
  resolved: ResolvedCategory;
  articles: NewsArticle[];
  meta: PaginationMeta;
  error: {
    message: string;
    status: number;
  } | null;
}

export async function getCategoryPageData(
  slug: string,
  page = 1,
  limit = 10
): Promise<CategoryPageData> {
  try {
    const categories = await fetchPublicCategories();
    const resolved = resolveCategory(slug, categories);

    if (!resolved.isKnown) {
      return {
        resolved,
        articles: [],
        meta: { page, limit, total: 0, totalPages: 0 },
        error: null,
      };
    }

    if (!resolved.backendExists) {
      return {
        resolved,
        articles: [],
        meta: { page, limit, total: 0, totalPages: 0 },
        error: null,
      };
    }

    const { articles, meta } = await fetchPublishedNewsPaginated({
      page,
      limit,
      category: resolved.querySlug,
    });

    return {
      resolved,
      articles,
      meta,
      error: null,
    };
  } catch (error) {
    const fallbackResolved = resolveCategory(slug, []);
    if (error instanceof ApiClientError) {
      return {
        resolved: fallbackResolved,
        articles: [],
        meta: { page, limit, total: 0, totalPages: 0 },
        error: {
          message: error.message,
          status: error.status,
        },
      };
    }
    return {
      resolved: fallbackResolved,
      articles: [],
      meta: { page, limit, total: 0, totalPages: 0 },
      error: {
        message: "Unable to load category stories at the moment.",
        status: 500,
      },
    };
  }
}

export const fetchPublishedArticleBySlug = cache(async (
  slug: string
): Promise<NewsArticle | null> => {
  const normalizedSlug = slug.trim().toLowerCase();
  if (!normalizedSlug) {
    return null;
  }

  try {
    const response = await apiFetch<BackendNewsArticle>(
      `${publicApiEndpoints.publicNews}/${encodeURIComponent(normalizedSlug)}`,
      {
        next: {
          revalidate: 60,
          tags: ["public-news", `news:${normalizedSlug}`],
        },
      }
    );

    if (!response.data) {
      return null;
    }

    return normalizeNewsArticle(response.data);
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) {
      return null;
    }
    throw error;
  }
});

export const fetchPublicCategories = cache(async (): Promise<CategorySummary[]> => {
  const response = await apiFetch<CategorySummary[]>(
    publicApiEndpoints.publicCategories,
    {
      next: { revalidate: 300, tags: ["public-categories"] },
    }
  );

  const items = Array.isArray(response.data) ? response.data : [];
  return items.filter((cat) => cat.isActive !== false);
});

export async function getHomepageData(): Promise<HomepageData> {
  try {
    const [articles, categories] = await Promise.all([
      fetchPublishedNews({ page: 1, limit: 40 }),
      fetchPublicCategories().catch(() => [] as CategorySummary[]),
    ]);

    return {
      articles,
      categories,
      error: null,
    };
  } catch (error) {
    if (error instanceof ApiClientError) {
      return {
        articles: [],
        categories: [],
        error: {
          message: error.message,
          status: error.status,
        },
      };
    }

    return {
      articles: [],
      categories: [],
      error: {
        message: "Unable to load published news at the moment.",
        status: 500,
      },
    };
  }
}

export function getRelatedArticles(
  currentArticle: NewsArticle,
  candidates: NewsArticle[],
  limit = 4
): NewsArticle[] {
  const currentTags = new Set(
    currentArticle.tags.map((tag) => tag.toLowerCase())
  );
  const currentCategory = currentArticle.categorySlug.toLowerCase();

  const scored = candidates
    .filter((item) => item.id !== currentArticle.id && item.slug !== currentArticle.slug)
    .map((item, index) => {
      const sameCategory =
        item.categorySlug.toLowerCase() === currentCategory ? 10 : 0;
      const sharedTags = item.tags.reduce(
        (count, tag) =>
          currentTags.has(tag.toLowerCase()) ? count + 1 : count,
        0
      );
      return {
        item,
        score: sameCategory + sharedTags * 2,
        index,
      };
    });

  scored.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return a.index - b.index;
  });

  return scored.slice(0, limit).map((entry) => entry.item);
}

const CATEGORY_SLUG_ALIASES: Record<string, string[]> = {
  telugu: ["telugu", "tollywood"],
  tamil: ["tamil", "kollywood"],
  malayalam: ["malayalam", "mollywood"],
  kannada: ["kannada", "sandalwood"],
  bollywood: ["bollywood", "hindi"],
  ott: ["ott", "streaming"],
};

export function buildCategorySections(
  articles: NewsArticle[],
  categories: CategorySummary[]
): CategorySectionData[] {
  const categoryBySlug = new Map(
    categories.map((cat) => [cat.slug.toLowerCase(), cat])
  );

  return homepageCategoryOrder.map((entry) => {
    const candidateSlugs = CATEGORY_SLUG_ALIASES[entry.slug] ?? [entry.slug];
    const matchedCategory = candidateSlugs
      .map((s) => categoryBySlug.get(s))
      .find(Boolean);

    const matching = articles
      .filter((article) =>
        candidateSlugs.includes(article.categorySlug.toLowerCase())
      )
      .slice(0, 3);

    return {
      slug: matchedCategory?.slug || entry.slug,
      eyebrow: entry.eyebrow,
      title: matchedCategory?.name || entry.title,
      articles: matching,
    };
  });
}

// ---------------------------------------------------------------------------
// Public Celebrities & Movies API
// ---------------------------------------------------------------------------
interface BackendCelebrityPayload {
  _id: string;
  fullName: string;
  displayName: string;
  slug: string;
  profileImage?: { url?: string; alt?: string };
  professions?: string[];
  shortBiography?: string;
  dateOfBirth?: string | null;
  birthplace?: string;
  height?: string;
  nationality?: string;
  debutMovie?: string;
  debutYear?: number | null;
  socialLinks?: {
    instagram?: string;
    x?: string;
    youtube?: string;
    website?: string;
  };
  gallery?: Array<{ url: string; alt?: string; caption?: string }>;
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    canonicalUrl?: string;
  };
  isFeatured?: boolean;
  filmography?: Array<{
    _id: string;
    title: string;
    slug: string;
    posterImage?: { url?: string; alt?: string };
    releaseDate?: string | null;
    language?: string;
    movieStatus?: "Upcoming" | "Released" | "Postponed" | "Cancelled";
    characterName?: string;
    roleType?: string;
    crewRoles?: string[];
  }>;
  relatedNews?: BackendNewsArticle[];
  createdAt?: string;
  updatedAt?: string;
}

interface BackendMoviePayload {
  _id: string;
  title: string;
  slug: string;
  posterImage?: { url?: string; alt?: string };
  backdropImage?: { url?: string; alt?: string };
  shortDescription?: string;
  fullSynopsis?: string;
  releaseDate?: string | null;
  language?: string;
  genres?: string[];
  runtimeMinutes?: number | null;
  certification?: string;
  productionHouse?: string;
  budget?: string;
  boxOfficeCollection?: string;
  movieStatus?: "Upcoming" | "Released" | "Postponed" | "Cancelled";
  cast?: Array<{
    celebrity?: {
      _id: string;
      displayName: string;
      fullName?: string;
      slug: string;
      profileImage?: { url?: string; alt?: string };
      professions?: string[];
    } | null;
    characterName?: string;
    castOrder?: number;
    roleType?: "Lead" | "Supporting";
  }>;
  crew?: Array<{
    celebrity?: {
      _id: string;
      displayName: string;
      fullName?: string;
      slug: string;
      profileImage?: { url?: string; alt?: string };
      professions?: string[];
    } | null;
    department?: string;
  }>;
  rating?: {
    value: number | null;
    scale: number;
    sourceType: "Editorial" | "Critics" | "None";
    ratingCount?: number | null;
  };
  trailerUrl?: string;
  officialWebsite?: string;
  gallery?: Array<{ url: string; alt?: string; caption?: string }>;
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    canonicalUrl?: string;
  };
  isFeatured?: boolean;
  relatedNews?: BackendNewsArticle[];
  relatedMovies?: Array<{
    _id: string;
    title: string;
    slug: string;
    posterImage?: { url?: string; alt?: string };
    releaseDate?: string | null;
    language?: string;
    movieStatus?: "Upcoming" | "Released" | "Postponed" | "Cancelled";
  }>;
  createdAt?: string;
  updatedAt?: string;
}

export function normalizePublicCelebrity(
  raw: BackendCelebrityPayload
): PublicCelebrity {
  return {
    id: raw._id,
    fullName: raw.fullName,
    displayName: raw.displayName,
    slug: raw.slug,
    profileImage: raw.profileImage?.url
      ? {
          url: raw.profileImage.url,
          alt: raw.profileImage.alt || raw.displayName,
        }
      : null,
    professions: Array.isArray(raw.professions) ? raw.professions : [],
    shortBiography: raw.shortBiography || "",
    dateOfBirth: raw.dateOfBirth || null,
    birthplace: raw.birthplace || undefined,
    height: raw.height || undefined,
    nationality: raw.nationality || undefined,
    debutMovie: raw.debutMovie || undefined,
    debutYear: raw.debutYear ?? null,
    socialLinks: raw.socialLinks,
    gallery: Array.isArray(raw.gallery)
      ? raw.gallery
          .filter((g) => g && g.url)
          .map((g) => ({
            url: g.url,
            alt: g.alt || raw.displayName,
            caption: g.caption || undefined,
          }))
      : [],
    seo: raw.seo,
    isFeatured: Boolean(raw.isFeatured),
    filmography: Array.isArray(raw.filmography)
      ? raw.filmography.map((m) => ({
          id: m._id,
          title: m.title,
          slug: m.slug,
          posterImage: m.posterImage?.url
            ? { url: m.posterImage.url, alt: m.posterImage.alt || m.title }
            : null,
          releaseDate: m.releaseDate || null,
          language: m.language || "",
          movieStatus: m.movieStatus || "Upcoming",
          characterName: m.characterName || undefined,
          roleType: m.roleType || undefined,
          crewRoles: Array.isArray(m.crewRoles) ? m.crewRoles : [],
        }))
      : [],
    relatedNews: Array.isArray(raw.relatedNews)
      ? raw.relatedNews
          .map(normalizeNewsArticle)
          .filter((n): n is NewsArticle => n !== null)
      : [],
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

export function normalizePublicMovie(raw: BackendMoviePayload): PublicMovie {
  return {
    id: raw._id,
    title: raw.title,
    slug: raw.slug,
    posterImage: raw.posterImage?.url
      ? { url: raw.posterImage.url, alt: raw.posterImage.alt || raw.title }
      : null,
    backdropImage: raw.backdropImage?.url
      ? { url: raw.backdropImage.url, alt: raw.backdropImage.alt || raw.title }
      : null,
    shortDescription: raw.shortDescription || undefined,
    fullSynopsis: raw.fullSynopsis || undefined,
    releaseDate: raw.releaseDate || null,
    language: raw.language || "",
    genres: Array.isArray(raw.genres) ? raw.genres : [],
    runtimeMinutes: raw.runtimeMinutes ?? null,
    certification: raw.certification || undefined,
    productionHouse: raw.productionHouse || undefined,
    budget: raw.budget || undefined,
    boxOfficeCollection: raw.boxOfficeCollection || undefined,
    movieStatus: raw.movieStatus || "Upcoming",
    cast: Array.isArray(raw.cast)
      ? raw.cast
          .filter((entry) => entry && entry.celebrity && entry.celebrity.slug)
          .map((entry, idx) => ({
            celebrity: {
              id: entry.celebrity!._id,
              displayName: entry.celebrity!.displayName,
              fullName: entry.celebrity!.fullName || entry.celebrity!.displayName,
              slug: entry.celebrity!.slug,
              profileImage: entry.celebrity!.profileImage?.url
                ? {
                    url: entry.celebrity!.profileImage.url,
                    alt:
                      entry.celebrity!.profileImage.alt ||
                      entry.celebrity!.displayName,
                  }
                : null,
              professions: Array.isArray(entry.celebrity!.professions)
                ? entry.celebrity!.professions
                : [],
            },
            characterName: entry.characterName || undefined,
            castOrder: entry.castOrder || idx + 1,
            roleType: entry.roleType || "Lead",
          }))
      : [],
    crew: Array.isArray(raw.crew)
      ? raw.crew
          .filter((entry) => entry && entry.celebrity && entry.celebrity.slug)
          .map((entry) => ({
            celebrity: {
              id: entry.celebrity!._id,
              displayName: entry.celebrity!.displayName,
              fullName: entry.celebrity!.fullName || entry.celebrity!.displayName,
              slug: entry.celebrity!.slug,
              profileImage: entry.celebrity!.profileImage?.url
                ? {
                    url: entry.celebrity!.profileImage.url,
                    alt:
                      entry.celebrity!.profileImage.alt ||
                      entry.celebrity!.displayName,
                  }
                : null,
              professions: Array.isArray(entry.celebrity!.professions)
                ? entry.celebrity!.professions
                : [],
            },
            department: entry.department || "Crew",
          }))
      : [],
    rating: raw.rating,
    trailerUrl: raw.trailerUrl || undefined,
    officialWebsite: raw.officialWebsite || undefined,
    gallery: Array.isArray(raw.gallery)
      ? raw.gallery
          .filter((g) => g && g.url)
          .map((g) => ({
            url: g.url,
            alt: g.alt || raw.title,
            caption: g.caption || undefined,
          }))
      : [],
    seo: raw.seo,
    isFeatured: Boolean(raw.isFeatured),
    relatedNews: Array.isArray(raw.relatedNews)
      ? raw.relatedNews
          .map(normalizeNewsArticle)
          .filter((n): n is NewsArticle => n !== null)
      : [],
    relatedMovies: Array.isArray(raw.relatedMovies)
      ? raw.relatedMovies.map((m) => ({
          id: m._id,
          title: m.title,
          slug: m.slug,
          posterImage: m.posterImage?.url
            ? { url: m.posterImage.url, alt: m.posterImage.alt || m.title }
            : null,
          releaseDate: m.releaseDate || null,
          language: m.language || "",
          movieStatus: m.movieStatus || "Upcoming",
        }))
      : [],
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

export async function fetchPublicCelebritiesPaginated(params?: {
  page?: number;
  limit?: number;
  q?: string;
  profession?: string;
}): Promise<{ celebrities: PublicCelebrity[]; meta: PaginationMeta }> {
  const page = Math.max(1, params?.page ?? 1);
  const limit = Math.min(50, Math.max(1, params?.limit ?? 12));
  const q = normalizeSearchQuery(params?.q);

  const response = await apiFetch<BackendCelebrityPayload[]>(
    publicApiEndpoints.publicCelebrities,
    {
      params: {
        page,
        limit,
        q: q || undefined,
        profession: params?.profession || undefined,
      },
      next: q ? { revalidate: 0 } : { revalidate: 60, tags: ["public-celebrities"] },
    }
  );

  const items = Array.isArray(response.data) ? response.data : [];
  const celebrities = items.map(normalizePublicCelebrity);

  return {
    celebrities,
    meta: response.meta ?? {
      page,
      limit,
      total: celebrities.length,
      totalPages: celebrities.length > 0 ? 1 : 0,
    },
  };
}

export const fetchPublicCelebrityBySlug = cache(
  async (slug: string): Promise<PublicCelebrity | null> => {
    const normalizedSlug = slug.trim().toLowerCase();
    if (!normalizedSlug) return null;

    try {
      const response = await apiFetch<BackendCelebrityPayload>(
        `${publicApiEndpoints.publicCelebrities}/${encodeURIComponent(normalizedSlug)}`,
        {
          next: {
            revalidate: 60,
            tags: ["public-celebrities", `celebrity:${normalizedSlug}`],
          },
        }
      );
      if (!response.data) return null;
      return normalizePublicCelebrity(response.data);
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 404) {
        return null;
      }
      throw error;
    }
  }
);

export async function fetchPublicMoviesPaginated(params?: {
  page?: number;
  limit?: number;
  q?: string;
  movieStatus?: string;
  language?: string;
  genre?: string;
}): Promise<{ movies: PublicMovie[]; meta: PaginationMeta }> {
  const page = Math.max(1, params?.page ?? 1);
  const limit = Math.min(50, Math.max(1, params?.limit ?? 12));
  const q = normalizeSearchQuery(params?.q);

  const response = await apiFetch<BackendMoviePayload[]>(
    publicApiEndpoints.publicMovies,
    {
      params: {
        page,
        limit,
        q: q || undefined,
        movieStatus: params?.movieStatus || undefined,
        language: params?.language || undefined,
        genre: params?.genre || undefined,
      },
      next: q ? { revalidate: 0 } : { revalidate: 60, tags: ["public-movies"] },
    }
  );

  const items = Array.isArray(response.data) ? response.data : [];
  const movies = items.map(normalizePublicMovie);

  return {
    movies,
    meta: response.meta ?? {
      page,
      limit,
      total: movies.length,
      totalPages: movies.length > 0 ? 1 : 0,
    },
  };
}

export const fetchPublicMovieBySlug = cache(
  async (slug: string): Promise<PublicMovie | null> => {
    const normalizedSlug = slug.trim().toLowerCase();
    if (!normalizedSlug) return null;

    try {
      const response = await apiFetch<BackendMoviePayload>(
        `${publicApiEndpoints.publicMovies}/${encodeURIComponent(normalizedSlug)}`,
        {
          next: {
            revalidate: 60,
            tags: ["public-movies", `movie:${normalizedSlug}`],
          },
        }
      );
      if (!response.data) return null;
      return normalizePublicMovie(response.data);
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 404) {
        return null;
      }
      throw error;
    }
  }
);
