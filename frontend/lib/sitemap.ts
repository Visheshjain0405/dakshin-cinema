import type { MetadataRoute } from "next";
import { EDITORIAL_CATEGORIES } from "../config/categories";
import { footerSecondaryLinks } from "../config/navigation";
import { getSiteUrl, siteConfig } from "../config/site";
import {
  fetchPublicCategories,
  fetchPublicCelebritiesPaginated,
  fetchPublicMoviesPaginated,
  fetchPublishedNewsPaginated,
} from "./api";
import type {
  CategorySummary,
  NewsArticle,
  PublicCelebrity,
  PublicMovie,
} from "../types";

export const MAX_SITEMAP_URLS = 50000;
const NEWS_WINDOW_MS = 48 * 60 * 60 * 1000;

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function fetchAllPublishedArticlesForSitemap(
  maxUrls = MAX_SITEMAP_URLS
): Promise<NewsArticle[]> {
  const collected: NewsArticle[] = [];
  let page = 1;
  const limit = 50;

  try {
    while (collected.length < maxUrls) {
      const { articles, meta } = await fetchPublishedNewsPaginated({
        page,
        limit,
      });

      if (!articles.length) {
        break;
      }

      collected.push(...articles);

      if (page >= meta.totalPages || meta.totalPages === 0) {
        break;
      }
      page += 1;
    }
  } catch {
    return collected;
  }

  return collected.slice(0, maxUrls);
}

export function buildMainSitemapEntries(
  articles: NewsArticle[],
  categories: CategorySummary[],
  movies: PublicMovie[] = [],
  celebrities: PublicCelebrity[] = []
): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();
  const entries: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      changeFrequency: "hourly",
      priority: 1,
    },
    {
      url: `${baseUrl}/movies`,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/celebrities`,
      changeFrequency: "daily",
      priority: 0.8,
    },
  ];

  // Include only active backend categories mapped cleanly to canonical slugs
  for (const cat of categories) {
    if (cat.isActive === false || !cat.slug) continue;
    const configured = EDITORIAL_CATEGORIES.find(
      (item) =>
        item.slug === cat.slug.toLowerCase() ||
        item.aliases.includes(cat.slug.toLowerCase())
    );
    const canonicalSlug = configured ? configured.slug : cat.slug.toLowerCase();
    entries.push({
      url: `${baseUrl}/category/${canonicalSlug}`,
      changeFrequency: "daily",
      priority: 0.8,
    });
  }

  // Include indexable informational & legal pages
  for (const page of footerSecondaryLinks) {
    if (!page.href.startsWith("/")) continue;
    entries.push({
      url: `${baseUrl}${page.href}`,
      changeFrequency: "monthly",
      priority: 0.5,
    });
  }

  // Deduplicate category URLs in case aliases overlap
  const seenUrls = new Set<string>();
  const uniqueEntries: MetadataRoute.Sitemap = [];
  for (const entry of entries) {
    if (!seenUrls.has(entry.url)) {
      seenUrls.add(entry.url);
      uniqueEntries.push(entry);
    }
  }

  for (const article of articles) {
    if (uniqueEntries.length >= MAX_SITEMAP_URLS) break;
    if (article.status !== "published" || !article.slug) continue;

    const url = `${baseUrl}/news/${article.slug}`;
    if (seenUrls.has(url)) continue;
    seenUrls.add(url);

    const lastModDate = new Date(article.updatedAt || article.publishedAt);
    uniqueEntries.push({
      url,
      lastModified: Number.isNaN(lastModDate.getTime())
        ? undefined
        : lastModDate,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  for (const movie of movies) {
    if (uniqueEntries.length >= MAX_SITEMAP_URLS) break;
    if (!movie.slug) continue;
    const url = `${baseUrl}/movie/${movie.slug}`;
    if (seenUrls.has(url)) continue;
    seenUrls.add(url);
    uniqueEntries.push({
      url,
      lastModified: movie.updatedAt ? new Date(movie.updatedAt) : undefined,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  for (const celeb of celebrities) {
    if (uniqueEntries.length >= MAX_SITEMAP_URLS) break;
    if (!celeb.slug) continue;
    const url = `${baseUrl}/celebrity/${celeb.slug}`;
    if (seenUrls.has(url)) continue;
    seenUrls.add(url);
    uniqueEntries.push({
      url,
      lastModified: celeb.updatedAt ? new Date(celeb.updatedAt) : undefined,
      changeFrequency: "weekly",
      priority: 0.6,
    });
  }

  return uniqueEntries;
}

export function filterRecentNewsArticles(
  articles: NewsArticle[],
  now: Date = new Date()
): NewsArticle[] {
  const nowMs = now.getTime();
  return articles.filter((article) => {
    if (article.status !== "published" || !article.slug || !article.publishedAt) {
      return false;
    }
    const pubMs = new Date(article.publishedAt).getTime();
    if (Number.isNaN(pubMs)) {
      return false;
    }
    const ageMs = nowMs - pubMs;
    return ageMs >= 0 && ageMs <= NEWS_WINDOW_MS;
  });
}

export function buildNewsSitemapXml(
  articles: NewsArticle[],
  now: Date = new Date()
): string {
  const baseUrl = getSiteUrl();
  const recentArticles = filterRecentNewsArticles(articles, now).slice(
    0,
    1000
  );

  const urlNodes = recentArticles
    .map((article) => {
      const loc = escapeXml(`${baseUrl}/news/${article.slug}`);
      const pubDate = escapeXml(new Date(article.publishedAt).toISOString());
      const title = escapeXml(article.title);
      const pubName = escapeXml(siteConfig.publisherName);
      const lang = escapeXml(siteConfig.language);

      return [
        "  <url>",
        `    <loc>${loc}</loc>`,
        "    <news:news>",
        "      <news:publication>",
        `        <news:name>${pubName}</news:name>`,
        `        <news:language>${lang}</news:language>`,
        "      </news:publication>",
        `      <news:publication_date>${pubDate}</news:publication_date>`,
        `      <news:title>${title}</news:title>`,
        "    </news:news>",
        "  </url>",
      ].join("\n");
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">',
    urlNodes,
    "</urlset>",
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildRobotsConfig(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/search"],
      },
    ],
    sitemap: [`${baseUrl}/sitemap.xml`, `${baseUrl}/news-sitemap.xml`],
  };
}

export async function getSitemapData() {
  const [articles, categories, moviesRes, celebsRes] = await Promise.all([
    fetchAllPublishedArticlesForSitemap(),
    fetchPublicCategories().catch(() => [] as CategorySummary[]),
    fetchPublicMoviesPaginated({ page: 1, limit: 50 }).catch(() => ({
      movies: [] as PublicMovie[],
    })),
    fetchPublicCelebritiesPaginated({ page: 1, limit: 50 }).catch(() => ({
      celebrities: [] as PublicCelebrity[],
    })),
  ]);

  return {
    articles,
    categories,
    movies: moviesRes.movies,
    celebrities: celebsRes.celebrities,
  };
}
