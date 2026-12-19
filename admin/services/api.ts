import type {
  AdminUser,
  ApiResponse,
  Category,
  Celebrity,
  DashboardStats,
  Movie,
  NewsArticle,
  PaginationMeta,
  ScrapeLog,
  ScrapedArticle,
  ScraperStatusResponse,
  SeoValidationReport,
  SettingsData
} from '@/types';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') || 'http://localhost:5050/api';

const TOKEN_STORAGE_KEY = 'dc_admin_bearer_token';

function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function setStoredToken(token: string | null) {
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export class ApiError extends Error {
  status: number;
  errors?: Array<{ field: string; message: string }>;

  constructor(
    message: string,
    status: number,
    errors?: Array<{ field: string; message: string }>
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${path}`;
  const token = getStoredToken();
  const res = await fetch(url, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });

  let payload: ApiResponse<T> | null = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok || !payload?.success) {
    throw new ApiError(
      payload?.message || `Request failed with status ${res.status}`,
      res.status,
      payload?.errors
    );
  }

  return payload;
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
export async function loginAdmin(email: string, password: string): Promise<AdminUser> {
  const res = await request<{ admin: AdminUser; token?: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
  if (res.data.token) {
    setStoredToken(res.data.token);
  }
  return res.data.admin;
}

export async function logoutAdmin(): Promise<void> {
  try {
    await request<null>('/auth/logout', { method: 'POST' });
  } finally {
    setStoredToken(null);
  }
}

export async function fetchCurrentAdmin(): Promise<AdminUser> {
  const res = await request<AdminUser>('/auth/me');
  return res.data;
}

export async function updateAdminProfile(name: string): Promise<AdminUser> {
  const res = await request<AdminUser>('/auth/profile', {
    method: 'PUT',
    body: JSON.stringify({ name })
  });
  return res.data;
}

export async function changeAdminPassword(
  currentPassword: string,
  newPassword: string
): Promise<string> {
  const res = await request<null>('/auth/change-password', {
    method: 'PUT',
    body: JSON.stringify({ currentPassword, newPassword })
  });
  return res.message;
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------
export async function fetchDashboardStats(): Promise<DashboardStats> {
  const res = await request<DashboardStats>('/dashboard/stats');
  return res.data;
}

// ---------------------------------------------------------------------------
// News
// ---------------------------------------------------------------------------
export interface NewsQueryParams {
  page?: number;
  limit?: number;
  status?: 'draft' | 'published';
  category?: string;
  isScraped?: boolean;
  trashed?: boolean;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
}

export async function fetchNewsList(
  params: NewsQueryParams = {}
): Promise<{ items: NewsArticle[]; meta: PaginationMeta }> {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.status) qs.set('status', params.status);
  if (params.category) qs.set('category', params.category);
  if (params.isScraped !== undefined) qs.set('isScraped', String(params.isScraped));
  if (params.trashed !== undefined) qs.set('trashed', String(params.trashed));
  if (params.search) qs.set('search', params.search);
  if (params.dateFrom) qs.set('dateFrom', params.dateFrom);
  if (params.dateTo) qs.set('dateTo', params.dateTo);

  const query = qs.toString();
  const res = await request<NewsArticle[]>(`/news${query ? `?${query}` : ''}`);
  return {
    items: res.data,
    meta: res.meta || { page: 1, limit: 12, total: res.data.length, totalPages: 1 }
  };
}

export async function fetchNewsById(id: string): Promise<NewsArticle> {
  const res = await request<NewsArticle>(`/news/${encodeURIComponent(id)}`);
  return res.data;
}

export interface SaveNewsInput {
  title: string;
  slug?: string;
  shortDescription?: string;
  content: string;
  category: string;
  status: 'draft' | 'published';
  featuredImage?: { url: string; alt: string; caption: string };
  seo?: { metaTitle: string; metaDescription: string; focusKeyword: string };
  tags?: string[];
  authorName?: string;
  canonicalUrl?: string;
  scrapedArticleId?: string | null;
}

export async function createNews(data: SaveNewsInput): Promise<NewsArticle> {
  const res = await request<NewsArticle>('/news', {
    method: 'POST',
    body: JSON.stringify(data)
  });
  return res.data;
}

export async function updateNews(id: string, data: Partial<SaveNewsInput>): Promise<NewsArticle> {
  const res = await request<NewsArticle>(`/news/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  });
  return res.data;
}

export async function updateNewsStatus(
  id: string,
  status: 'draft' | 'published'
): Promise<NewsArticle> {
  const res = await request<NewsArticle>(`/news/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status })
  });
  return res.data;
}

export async function trashNews(id: string): Promise<NewsArticle> {
  const res = await request<NewsArticle>(`/news/${encodeURIComponent(id)}/trash`, {
    method: 'PATCH'
  });
  return res.data;
}

export async function restoreNews(id: string): Promise<NewsArticle> {
  const res = await request<NewsArticle>(`/news/${encodeURIComponent(id)}/restore`, {
    method: 'PATCH'
  });
  return res.data;
}

export async function deleteNewsPermanently(id: string): Promise<void> {
  await request<{ id: string }>(`/news/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------
export async function fetchCategories(): Promise<Category[]> {
  const res = await request<Category[]>('/categories');
  return res.data;
}

export async function createCategory(data: {
  name: string;
  slug?: string;
  description?: string;
  isActive?: boolean;
}): Promise<Category> {
  const res = await request<Category>('/categories', {
    method: 'POST',
    body: JSON.stringify(data)
  });
  return res.data;
}

export async function updateCategory(
  id: string,
  data: { name?: string; slug?: string; description?: string; isActive?: boolean }
): Promise<Category> {
  const res = await request<Category>(`/categories/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  });
  return res.data;
}

export async function deleteCategory(id: string): Promise<void> {
  await request<{ id: string }>(`/categories/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

// ---------------------------------------------------------------------------
// Scraper
// ---------------------------------------------------------------------------
export async function fetchScraperStatus(): Promise<ScraperStatusResponse> {
  const res = await request<ScraperStatusResponse>('/scraper/status');
  return res.data;
}

export async function fetchScrapeLogs(
  page = 1,
  limit = 15
): Promise<{ items: ScrapeLog[]; meta: PaginationMeta }> {
  const res = await request<ScrapeLog[]>(`/scraper/logs?page=${page}&limit=${limit}`);
  return {
    items: res.data,
    meta: res.meta || { page, limit, total: res.data.length, totalPages: 1 }
  };
}

export async function triggerScrapeRun(): Promise<ScrapeLog> {
  const res = await request<ScrapeLog>('/scraper/run', { method: 'POST' });
  return res.data;
}

export async function fetchScrapedArticles(params: {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
} = {}): Promise<{ items: ScrapedArticle[]; meta: PaginationMeta }> {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.status) qs.set('status', params.status);
  if (params.search) qs.set('search', params.search);
  const query = qs.toString();

  const res = await request<ScrapedArticle[]>(`/scraper/articles${query ? `?${query}` : ''}`);
  return {
    items: res.data,
    meta: res.meta || { page: 1, limit: 12, total: res.data.length, totalPages: 1 }
  };
}

export async function fetchScrapedArticleById(id: string): Promise<ScrapedArticle> {
  const res = await request<ScrapedArticle>(`/scraper/articles/${encodeURIComponent(id)}`);
  return res.data;
}

export async function updateScrapedArticleStatus(
  id: string,
  reviewStatus: 'pending' | 'selected' | 'ignored'
): Promise<ScrapedArticle> {
  const res = await request<ScrapedArticle>(
    `/scraper/articles/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ reviewStatus })
    }
  );
  return res.data;
}

export async function postScrapedToMainNews(id: string): Promise<NewsArticle> {
  const res = await request<NewsArticle>(
    `/scraper/articles/${encodeURIComponent(id)}/post-to-main`,
    { method: 'POST' }
  );
  return res.data;
}

export async function regenerateNewsWithAI(id: string): Promise<NewsArticle> {
  const res = await request<NewsArticle>(
    `/news/${encodeURIComponent(id)}/regenerate-ai`,
    { method: 'POST' }
  );
  return res.data;
}

export async function regenerateNewsSeo(id: string): Promise<NewsArticle> {
  const res = await request<NewsArticle>(
    `/news/${encodeURIComponent(id)}/regenerate-seo`,
    { method: 'POST' }
  );
  return res.data;
}

export async function validateNewsSeo(payload: {
  title: string;
  slug: string;
  focusKeyword: string;
  seoTitle: string;
  metaDescription: string;
  imageAlt: string;
  content: string;
}): Promise<SeoValidationReport> {
  const res = await request<SeoValidationReport>('/news/validate-seo', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  return res.data;
}

export async function autoEnrichNewsContent(payload: {
  content: string;
  category?: string;
  tags?: string[];
  focusKeyword?: string;
  secondaryKeywords?: string[];
  relatedMovies?: string[];
  relatedCelebrities?: string[];
  excludeId?: string;
}): Promise<{ content: string; wordCount: number }> {
  const res = await request<{ content: string; wordCount: number }>('/news/auto-enrich', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  return res.data;
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------
export async function fetchSettings(): Promise<SettingsData> {
  const res = await request<SettingsData>('/settings');
  return res.data;
}

export async function updateSettings(data: Partial<SettingsData>): Promise<SettingsData> {
  const res = await request<SettingsData>('/settings', {
    method: 'PUT',
    body: JSON.stringify(data)
  });
  return res.data;
}

// ---------------------------------------------------------------------------
// Celebrities
// ---------------------------------------------------------------------------
export interface CelebrityQueryParams {
  page?: number;
  limit?: number;
  profession?: string;
  isFeatured?: string;
  publishStatus?: 'draft' | 'published';
  search?: string;
}

export async function fetchCelebrities(params: CelebrityQueryParams = {}): Promise<{
  items: Celebrity[];
  meta: PaginationMeta;
}> {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') qs.set(k, String(v));
  });
  const res = await request<Celebrity[]>(`/celebrities?${qs.toString()}`);
  return {
    items: res.data,
    meta: res.meta || { page: 1, limit: 12, total: res.data.length, totalPages: 1 }
  };
}

export async function fetchCelebrity(id: string): Promise<Celebrity> {
  const res = await request<Celebrity>(`/celebrities/${encodeURIComponent(id)}`);
  return res.data;
}

export async function createCelebrity(
  payload: Record<string, unknown>
): Promise<Celebrity> {
  const res = await request<Celebrity>('/celebrities', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  return res.data;
}

export async function updateCelebrity(
  id: string,
  payload: Record<string, unknown>
): Promise<Celebrity> {
  const res = await request<Celebrity>(`/celebrities/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
  return res.data;
}

export async function deleteCelebrity(id: string): Promise<void> {
  await request<{ id: string }>(`/celebrities/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

// ---------------------------------------------------------------------------
// Movies
// ---------------------------------------------------------------------------
export interface MovieQueryParams {
  page?: number;
  limit?: number;
  movieStatus?: string;
  publishStatus?: 'draft' | 'published';
  language?: string;
  genre?: string;
  isFeatured?: string;
  search?: string;
}

export async function fetchMovies(params: MovieQueryParams = {}): Promise<{
  items: Movie[];
  meta: PaginationMeta;
}> {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') qs.set(k, String(v));
  });
  const res = await request<Movie[]>(`/movies?${qs.toString()}`);
  return {
    items: res.data,
    meta: res.meta || { page: 1, limit: 12, total: res.data.length, totalPages: 1 }
  };
}

export async function fetchMovie(id: string): Promise<Movie> {
  const res = await request<Movie>(`/movies/${encodeURIComponent(id)}`);
  return res.data;
}

export async function createMovie(
  payload: Record<string, unknown>
): Promise<Movie> {
  const res = await request<Movie>('/movies', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  return res.data;
}

export async function updateMovie(
  id: string,
  payload: Record<string, unknown>
): Promise<Movie> {
  const res = await request<Movie>(`/movies/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
  return res.data;
}

export async function deleteMovie(id: string): Promise<void> {
  await request<{ id: string }>(`/movies/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

// ---------------------------------------------------------------------------
// Media Upload
// ---------------------------------------------------------------------------
export interface UploadedMedia {
  id: string;
  url: string;
  filename: string;
  mimeType: string;
  size: number;
  folder?: string;
  storage?: 'cloudinary' | 'mongodb';
}

export async function uploadImageFile(
  file: File,
  folder = 'news'
): Promise<UploadedMedia> {
  const maxBytes = 5 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new ApiError('Image size must be 5 MB or less', 400);
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected image file'));
    reader.readAsDataURL(file);
  });

  const res = await request<UploadedMedia>('/media/upload', {
    method: 'POST',
    body: JSON.stringify({
      filename: file.name,
      mimeType: file.type,
      data: dataUrl,
      folder
    })
  });

  return res.data;
}
