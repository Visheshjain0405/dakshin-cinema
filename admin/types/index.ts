export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'super_admin';
  lastLoginAt?: string | null;
  createdAt?: string;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
  articleCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface FeaturedImage {
  url: string;
  alt: string;
  caption: string;
  title?: string;
}

export interface SeoMetadata {
  metaTitle: string;
  metaDescription: string;
  focusKeyword: string;
  secondaryKeywords?: string[];
}

export interface SeoCheckItem {
  id: string;
  category: 'Basic SEO' | 'Additional SEO' | 'Title Readability' | 'Content Readability';
  label: string;
  status: 'pass' | 'warning' | 'error';
  message: string;
}

export interface SeoValidationReport {
  wordCount: number;
  keywordDensity: number;
  bodyKwOccurrences: number;
  headingsCount: number;
  summary: {
    passCount: number;
    warningCount: number;
    errorCount: number;
    totalChecks: number;
    scorePercentage?: number;
  };
  checks: SeoCheckItem[];
}

export interface NewsSourceInfo {
  isScraped: boolean;
  originalUrl: string;
  siteName: string;
  author: string;
  scrapedAt?: string | null;
}

export interface NewsArticle {
  _id: string;
  title: string;
  slug: string;
  shortDescription: string;
  content: string;
  category: Category | string;
  status: 'draft' | 'published';
  publishedAt?: string | null;
  featuredImage: FeaturedImage;
  seo: SeoMetadata;
  tags?: string[];
  authorName?: string;
  canonicalUrl?: string;
  wordCount?: number;
  needsEditorialInput?: boolean;
  internalLinkSuggestions?: string[];
  scrapedArticleId?: string | null;
  relatedMovies?: Array<
    | {
        _id: string;
        title: string;
        slug: string;
        posterImage?: string | { url?: string; alt?: string };
        releaseDate?: string | null;
        language?: string;
        movieStatus?: string;
        publishStatus?: string;
      }
    | string
  >;
  relatedCelebrities?: Array<
    | {
        _id: string;
        displayName: string;
        fullName?: string;
        slug: string;
        profileImage?: string | { url?: string; alt?: string };
        professions?: string[];
        publishStatus?: string;
      }
    | string
  >;
  aiGeneration?: {
    isAiGenerated: boolean;
    provider: string;
    model: string;
    generatedAt?: string | null;
    sourceScraperRecordId?: string | null;
  };
  source?: NewsSourceInfo;
  createdBy?: { _id: string; name: string; email: string } | string | null;
  isTrashed?: boolean;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ScrapedArticle {
  _id: string;
  sourceName: string;
  sourceUrl: string;
  originalUrl: string;
  title: string;
  shortDescription: string;
  content: string;
  imageUrl: string;
  author: string;
  categoryName: string;
  publishedAt?: string | null;
  scrapedAt: string;
  scrapeLogId?: string | null;
  reviewStatus: 'pending' | 'selected' | 'transferred' | 'ignored';
  transferredNewsId?: string | null;
  transferredAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ScrapeLog {
  _id: string;
  sourceName: string;
  sourceUrl: string;
  status: 'running' | 'completed' | 'failed';
  triggeredBy: 'manual' | 'scheduled';
  startedAt: string;
  completedAt?: string | null;
  durationMs: number;
  discoveredCount: number;
  savedCount: number;
  duplicateCount: number;
  failedCount: number;
  errorMessages: string[];
}

export interface ScraperConfig {
  enabled: boolean;
  adapterKey: string;
  targetName: string;
  targetUrl: string;
  rateLimitMs: number;
  maxArticlesPerRun: number;
}

export interface ScraperStatusResponse {
  configured: boolean;
  isRunning: boolean;
  scraper: ScraperConfig;
  lastRun: ScrapeLog | null;
}

export interface DashboardStats {
  counts: {
    totalNews: number;
    publishedNews: number;
    draftNews: number;
    scrapedNews: number;
    trashedNews: number;
  };
  categoryStats: Array<{
    categoryId: string;
    name: string;
    slug: string;
    count: number;
  }>;
  recentNews: NewsArticle[];
  recentScrapeLogs: ScrapeLog[];
}

export interface SettingsData {
  _id?: string;
  key: string;
  siteName: string;
  siteDescription: string;
  scraper: ScraperConfig;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PaginationMeta;
  errors?: Array<{ field: string; message: string }>;
}

export type CelebrityProfession =
  | 'Actor'
  | 'Actress'
  | 'Director'
  | 'Producer'
  | 'Writer'
  | 'Music Director'
  | 'Cinematographer'
  | 'Editor'
  | 'Other';

export interface MediaGalleryItem {
  url: string;
  alt: string;
  caption: string;
}

export interface Celebrity {
  _id: string;
  fullName: string;
  displayName: string;
  slug: string;
  profileImage: {
    url: string;
    alt: string;
  };
  professions: CelebrityProfession[];
  shortBiography: string;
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
  gallery?: MediaGalleryItem[];
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    canonicalUrl?: string;
  };
  isFeatured: boolean;
  publishStatus: 'draft' | 'published';
  filmography?: Array<{
    _id: string;
    title: string;
    slug: string;
    posterImage?: { url: string; alt: string };
    releaseDate?: string | null;
    language: string;
    movieStatus: MovieStatus;
    publishStatus: 'draft' | 'published';
  }>;
  createdAt: string;
  updatedAt: string;
}

export type MovieStatus = 'Upcoming' | 'Released' | 'Postponed' | 'Cancelled';
export type RatingSourceType = 'Editorial' | 'Critics' | 'None';

export interface MovieCastEntry {
  celebrity: Celebrity | string;
  characterName: string;
  castOrder: number;
  roleType: 'Lead' | 'Supporting';
}

export interface MovieCrewEntry {
  celebrity: Celebrity | string;
  department: string;
}

export interface MovieRating {
  value: number | null;
  scale: number;
  sourceType: RatingSourceType;
  ratingCount?: number | null;
}

export interface Movie {
  _id: string;
  title: string;
  slug: string;
  posterImage?: { url: string; alt: string };
  backdropImage?: { url: string; alt: string };
  shortDescription?: string;
  fullSynopsis?: string;
  releaseDate?: string | null;
  language: string;
  genres: string[];
  runtimeMinutes?: number | null;
  certification?: string;
  productionHouse?: string;
  budget?: string;
  boxOfficeCollection?: string;
  movieStatus: MovieStatus;
  publishStatus: 'draft' | 'published';
  cast: MovieCastEntry[];
  crew: MovieCrewEntry[];
  rating?: MovieRating;
  trailerUrl?: string;
  officialWebsite?: string;
  gallery?: MediaGalleryItem[];
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    canonicalUrl?: string;
  };
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
}
