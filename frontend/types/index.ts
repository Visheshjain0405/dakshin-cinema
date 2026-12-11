export type ThemeMode = "light" | "dark";

export interface NavItem {
  label: string;
  href: string;
  description?: string;
}

export interface SocialLink {
  label: string;
  href: string;
  handle: string;
}

export interface FeaturedImage {
  url: string;
  alt: string;
  caption?: string;
  title?: string;
}

export interface SeoMetadata {
  metaTitle: string;
  metaDescription: string;
  focusKeyword: string;
  secondaryKeywords: string[];
}

export interface CategorySummary {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  isActive?: boolean;
  articleCount?: number;
}

export interface BackendNewsArticle {
  _id: string;
  title: string;
  slug: string;
  shortDescription?: string;
  content?: string;
  category?: {
    _id: string;
    name: string;
    slug: string;
  } | null;
  status: "draft" | "published";
  publishedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  featuredImage?: {
    url?: string;
    alt?: string;
    caption?: string;
    title?: string;
  };
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    focusKeyword?: string;
    secondaryKeywords?: string[];
  };
  wordCount?: number;
  tags?: string[];
  authorName?: string;
  canonicalUrl?: string;
  isTrashed?: boolean;
  relatedMovies?: Array<{
    _id: string;
    title: string;
    slug: string;
    posterImage?: { url?: string; alt?: string };
    releaseDate?: string | null;
    language?: string;
    movieStatus?: MovieStatus;
  }>;
  relatedCelebrities?: Array<{
    _id: string;
    displayName: string;
    fullName?: string;
    slug: string;
    profileImage?: { url?: string; alt?: string };
    professions?: string[];
  }>;
}

export interface NewsArticle {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  categoryName: string;
  categorySlug: string;
  image: FeaturedImage | null;
  author: string;
  publishedAt: string;
  updatedAt?: string;
  readTime: string;
  tags: string[];
  canonicalUrl?: string;
  status: "published";
  seo?: SeoMetadata;
  relatedMovies?: PublicMovieSummary[];
  relatedCelebrities?: PublicCelebritySummary[];
}

export interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface TickerItem {
  id: string;
  category: string;
  headline: string;
  href: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: ApiFieldError[];
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export interface CategorySectionData {
  title: string;
  eyebrow: string;
  slug: string;
  articles: NewsArticle[];
}

export interface HomepageData {
  articles: NewsArticle[];
  categories: CategorySummary[];
  error: {
    message: string;
    status: number;
  } | null;
}

export type MovieStatus = "Upcoming" | "Released" | "Postponed" | "Cancelled";

export interface MediaGalleryItem {
  url: string;
  alt: string;
  caption?: string;
}

export interface PublicCelebritySummary {
  id: string;
  displayName: string;
  fullName: string;
  slug: string;
  profileImage: { url: string; alt: string } | null;
  professions: string[];
}

export interface PublicFilmographyItem {
  id: string;
  title: string;
  slug: string;
  posterImage: { url: string; alt: string } | null;
  releaseDate?: string | null;
  language: string;
  movieStatus: MovieStatus;
  characterName?: string;
  roleType?: string;
  crewRoles?: string[];
}

export interface PublicCelebrity {
  id: string;
  publishStatus?: string;
  fullName: string;
  displayName: string;
  slug: string;
  profileImage: { url: string; alt: string } | null;
  professions: string[];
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
  gallery: MediaGalleryItem[];
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    canonicalUrl?: string;
  };
  isFeatured: boolean;
  filmography: PublicFilmographyItem[];
  relatedNews: NewsArticle[];
  createdAt?: string;
  updatedAt?: string;
}

export interface PublicMovieSummary {
  id: string;
  title: string;
  slug: string;
  posterImage: { url: string; alt: string } | null;
  releaseDate?: string | null;
  language: string;
  movieStatus: MovieStatus;
}

export interface PublicCastMember {
  celebrity: PublicCelebritySummary;
  characterName?: string;
  castOrder: number;
  roleType: "Lead" | "Supporting";
}

export interface PublicCrewMember {
  celebrity: PublicCelebritySummary;
  department: string;
}

export interface PublicMovie {
  id: string;
  publishStatus?: string;
  title: string;
  slug: string;
  posterImage: { url: string; alt: string } | null;
  backdropImage: { url: string; alt: string } | null;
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
  cast: PublicCastMember[];
  crew: PublicCrewMember[];
  rating?: {
    value: number | null;
    scale: number;
    sourceType: "Editorial" | "Critics" | "None";
    ratingCount?: number | null;
  };
  trailerUrl?: string;
  officialWebsite?: string;
  gallery: MediaGalleryItem[];
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    canonicalUrl?: string;
  };
  isFeatured: boolean;
  relatedNews: NewsArticle[];
  relatedMovies: PublicMovieSummary[];
  createdAt?: string;
  updatedAt?: string;
}
