import test from "node:test";
import assert from "node:assert/strict";
import { normalizeSiteUrl, siteConfig } from "../config/site";
import { resolveCategory } from "../config/categories";
import { buildArticleJsonLd, resolveArticleUrl } from "../lib/articleSeo";
import { buildCategoryMetadata } from "../lib/categorySeo";
import { buildSearchMetadata } from "../lib/searchSeo";
import { buildHomepageJsonLd } from "../lib/seoHome";
import {
  buildMainSitemapEntries,
  buildNewsSitemapXml,
  buildRobotsConfig,
  escapeXml,
  fetchAllPublishedArticlesForSitemap,
  filterRecentNewsArticles,
} from "../lib/sitemap";
import type { CategorySummary, NewsArticle } from "../types";

function makeArticle(overrides: Partial<NewsArticle> = {}): NewsArticle {
  return {
    id: "a1",
    title: "Pushpa & Kalki: Box Office Milestone",
    slug: "pushpa-kalki-box-office",
    excerpt: "Editorial summary",
    content: "<p>Full body</p>",
    categoryName: "Tollywood",
    categorySlug: "tollywood",
    image: { url: "https://cdn.example.com/poster.jpg", alt: "Poster" },
    author: "Dakshin Desk",
    publishedAt: "2026-12-05T08:00:00.000Z",
    updatedAt: "2026-12-05T09:00:00.000Z",
    readTime: "4 min read",
    tags: ["tollywood"],
    status: "published",
    ...overrides,
  };
}

test("buildMainSitemapEntries includes homepage, active categories, and published articles while excluding inactive/search", () => {
  const categories: CategorySummary[] = [
    { _id: "1", name: "Tollywood", slug: "tollywood", isActive: true },
    { _id: "2", name: "Inactive", slug: "inactive-cat", isActive: false },
  ];

  const articles: NewsArticle[] = [
    makeArticle({ id: "1", slug: "valid-published-story" }),
  ];

  const entries = buildMainSitemapEntries(articles, categories);
  const urls = entries.map((e) => e.url);

  assert.ok(urls.includes(`${siteConfig.url}/`));
  assert.ok(urls.includes(`${siteConfig.url}/category/telugu`));
  assert.ok(urls.includes(`${siteConfig.url}/news/valid-published-story`));
  assert.ok(!urls.some((u) => u.includes("inactive-cat")));
  assert.ok(!urls.some((u) => u.includes("/search")));
});

test("fetchAllPublishedArticlesForSitemap paginates across multiple API pages", async () => {
  const originalFetch = global.fetch;
  let pagesRequested = 0;

  global.fetch = (async (input: RequestInfo | URL) => {
    const url = new URL(String(input));
    const page = Number(url.searchParams.get("page") || "1");
    pagesRequested += 1;

    return new Response(
      JSON.stringify({
        success: true,
        data: [
          {
            _id: `id-${page}`,
            title: `Article ${page}`,
            slug: `article-${page}`,
            status: "published",
            isTrashed: false,
            publishedAt: "2026-12-05T08:00:00.000Z",
          },
        ],
        meta: { page, limit: 50, total: 2, totalPages: 2 },
      }),
      { status: 200, headers: { "content-type": "application/json" } }
    );
  }) as typeof fetch;

  try {
    const all = await fetchAllPublishedArticlesForSitemap();
    assert.equal(pagesRequested, 2);
    assert.equal(all.length, 2);
    assert.equal(all[0].slug, "article-1");
    assert.equal(all[1].slug, "article-2");
  } finally {
    global.fetch = originalFetch;
  }
});

test("filterRecentNewsArticles and buildNewsSitemapXml enforce 48-hour window and escape XML", () => {
  const now = new Date("2026-12-05T12:00:00.000Z");
  const recent = makeArticle({
    id: "recent",
    slug: "recent-story",
    title: 'Director\'s Cut & "Special" <Preview>',
    publishedAt: "2026-12-04T18:00:00.000Z",
  });
  const stale = makeArticle({
    id: "stale",
    slug: "old-story",
    title: "Old Story",
    publishedAt: "2026-12-01T00:00:00.000Z",
  });

  const filtered = filterRecentNewsArticles([recent, stale], now);
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].slug, "recent-story");

  const xml = buildNewsSitemapXml([recent, stale], now);
  assert.ok(xml.includes('xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"'));
  assert.ok(xml.includes("<news:name>Dakshin Cinema</news:name>"));
  assert.ok(xml.includes("<news:language>en</news:language>"));
  assert.ok(xml.includes("recent-story"));
  assert.ok(!xml.includes("old-story"));
  assert.ok(
    xml.includes(
      escapeXml('Director\'s Cut & "Special" <Preview>')
    )
  );
});

test("buildRobotsConfig allows crawling, disallows /api/ and /search, and lists sitemaps", () => {
  const robots = buildRobotsConfig();
  const rules = Array.isArray(robots.rules) ? robots.rules[0] : robots.rules;
  assert.equal(rules.allow, "/");
  assert.deepEqual(rules.disallow, ["/api/", "/search"]);
  assert.deepEqual(robots.sitemap, [
    `${siteConfig.url}/sitemap.xml`,
    `${siteConfig.url}/news-sitemap.xml`,
  ]);
});

test("canonical URL normalization and untrusted external canonical rejection", () => {
  assert.equal(
    normalizeSiteUrl("https://dakshincinema.com/"),
    "https://dakshincinema.com"
  );

  const untrusted = makeArticle({
    slug: "my-article",
    canonicalUrl: "https://evil-external-site.com/stolen",
  });
  assert.equal(
    resolveArticleUrl(untrusted),
    `${siteConfig.url}/news/my-article`
  );

  const trusted = makeArticle({
    slug: "my-article",
    canonicalUrl: `${siteConfig.url}/news/my-article/`,
  });
  assert.equal(resolveArticleUrl(trusted), `${siteConfig.url}/news/my-article`);
});

test("structured data and indexing directives for homepage, article, category, and search", () => {
  const { organizationSchema, websiteSchema } = buildHomepageJsonLd();
  assert.equal(organizationSchema["@type"], "NewsMediaOrganization");
  assert.equal(websiteSchema["@type"], "WebSite");
  assert.equal(websiteSchema.potentialAction["@type"], "SearchAction");

  const { newsArticleSchema } = buildArticleJsonLd(makeArticle());
  assert.equal(newsArticleSchema["@type"], "NewsArticle");
  assert.equal(
    (newsArticleSchema.publisher as { "@type": string })["@type"],
    "NewsMediaOrganization"
  );

  const unavailableCat = resolveCategory("reviews", []);
  const unavailableMeta = buildCategoryMetadata(unavailableCat, 1);
  assert.deepEqual(unavailableMeta.robots, { index: false, follow: true });

  const searchMeta = buildSearchMetadata("prabhas", 1);
  assert.deepEqual(searchMeta.robots, { index: false, follow: true });
});
