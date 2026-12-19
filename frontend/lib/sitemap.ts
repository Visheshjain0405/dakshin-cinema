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

export async function fetchAllPublishedMoviesForSitemap(
  maxUrls = MAX_SITEMAP_URLS
): Promise<PublicMovie[]> {
  const collected: PublicMovie[] = [];
  let page = 1;
  const limit = 50;

  try {
    while (collected.length < maxUrls) {
      const { movies, meta } = await fetchPublicMoviesPaginated({
        page,
        limit,
      });

      if (!movies.length) {
        break;
      }

      collected.push(...movies);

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

export async function fetchAllPublishedCelebritiesForSitemap(
  maxUrls = MAX_SITEMAP_URLS
): Promise<PublicCelebrity[]> {
  const collected: PublicCelebrity[] = [];
  let page = 1;
  const limit = 50;

  try {
    while (collected.length < maxUrls) {
      const { celebrities, meta } = await fetchPublicCelebritiesPaginated({
        page,
        limit,
      });

      if (!celebrities.length) {
        break;
      }

      collected.push(...celebrities);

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
    if (movie.publishStatus && movie.publishStatus !== "published") continue;
    const url = `${baseUrl}/movie/${movie.slug}`;
    if (seenUrls.has(url)) continue;
    seenUrls.add(url);
    const movieModDate = movie.updatedAt ? new Date(movie.updatedAt) : null;
    uniqueEntries.push({
      url,
      lastModified:
        movieModDate && !Number.isNaN(movieModDate.getTime())
          ? movieModDate
          : undefined,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  for (const celeb of celebrities) {
    if (uniqueEntries.length >= MAX_SITEMAP_URLS) break;
    if (!celeb.slug) continue;
    if (celeb.publishStatus && celeb.publishStatus !== "published") continue;
    const url = `${baseUrl}/celebrity/${celeb.slug}`;
    if (seenUrls.has(url)) continue;
    seenUrls.add(url);
    const celebModDate = celeb.updatedAt ? new Date(celeb.updatedAt) : null;
    uniqueEntries.push({
      url,
      lastModified:
        celebModDate && !Number.isNaN(celebModDate.getTime())
          ? celebModDate
          : undefined,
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

  // Google Search Console rejects an empty <urlset> with "Missing XML tag: url".
  // If no article was published in the last 48h, fall back to up to 5 latest published articles.
  const fallbackArticles =
    recentArticles.length > 0
      ? recentArticles
      : articles
          .filter(
            (a) =>
              a.status === "published" &&
              Boolean(a.slug) &&
              Boolean(a.publishedAt) &&
              !Number.isNaN(new Date(a.publishedAt).getTime())
          )
          .sort(
            (a, b) =>
              new Date(b.publishedAt).getTime() -
              new Date(a.publishedAt).getTime()
          )
          .slice(0, 5);

  const urlNodes =
    fallbackArticles.length > 0
      ? fallbackArticles
          .map((article) => {
            const loc = escapeXml(`${baseUrl}/news/${article.slug}`);
            const pubDate = escapeXml(
              new Date(article.publishedAt).toISOString()
            );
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
          .join("\n")
      : `  <url>\n    <loc>${escapeXml(`${baseUrl}/`)}</loc>\n  </url>`;

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">',
    urlNodes,
    "</urlset>",
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildRssFeedXml(articles: NewsArticle[]): string {
  const baseUrl = getSiteUrl();
  const eligible = articles
    .filter(
      (article) =>
        article.status === "published" &&
        Boolean(article.slug) &&
        Boolean(article.publishedAt) &&
        !Number.isNaN(new Date(article.publishedAt).getTime())
    )
    .slice(0, 50);

  const itemsXml = eligible
    .map((article) => {
      const link = escapeXml(`${baseUrl}/news/${article.slug}`);
      const title = escapeXml(article.title);
      const description = escapeXml(
        article.seo?.metaDescription?.trim() || article.excerpt || article.title
      );
      const pubDate = escapeXml(new Date(article.publishedAt).toUTCString());
      const category = article.categoryName
        ? `\n      <category>${escapeXml(article.categoryName)}</category>`
        : "";

      return [
        "    <item>",
        `      <title>${title}</title>`,
        `      <link>${link}</link>`,
        `      <guid isPermaLink="true">${link}</guid>`,
        `      <pubDate>${pubDate}</pubDate>`,
        `      <description>${description}</description>${category}`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(siteConfig.name)}</title>`,
    `    <link>${escapeXml(baseUrl)}</link>`,
    `    <description>${escapeXml(siteConfig.description)}</description>`,
    `    <language>${escapeXml(siteConfig.language)}</language>`,
    `    <atom:link href="${escapeXml(`${baseUrl}/feed.xml`)}" rel="self" type="application/rss+xml" />`,
    itemsXml,
    "  </channel>",
    "</rss>",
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
        disallow: ["/api/"],
      },
    ],
    sitemap: [`${baseUrl}/sitemap.xml`, `${baseUrl}/news-sitemap.xml`],
  };
}

export async function getSitemapData() {
  const [articles, categories, movies, celebrities] = await Promise.all([
    fetchAllPublishedArticlesForSitemap(),
    fetchPublicCategories().catch(() => [] as CategorySummary[]),
    fetchAllPublishedMoviesForSitemap().catch(() => [] as PublicMovie[]),
    fetchAllPublishedCelebritiesForSitemap().catch(
      () => [] as PublicCelebrity[]
    ),
  ]);

  return {
    articles,
    categories,
    movies,
    celebrities,
  };
}
