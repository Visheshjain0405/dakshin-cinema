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
  buildRssFeedXml,
  escapeXml,
  fetchAllPublishedArticlesForSitemap,
  fetchAllPublishedCelebritiesForSitemap,
  fetchAllPublishedMoviesForSitemap,
  filterRecentNewsArticles,
} from "../lib/sitemap";
import {
  collectRevalidationTargets,
  parseRevalidationPayload,
  verifyRevalidationSecret,
} from "../lib/revalidate";
import type {
  CategorySummary,
  NewsArticle,
  PublicCelebrity,
  PublicMovie,
} from "../types";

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

  // When no article is within 48h, buildNewsSitemapXml must still emit <url> so Search Console doesn't error
  const fallbackXml = buildNewsSitemapXml([stale], now);
  assert.ok(fallbackXml.includes("<url>"));
  assert.ok(fallbackXml.includes("old-story"));

  const emptyXml = buildNewsSitemapXml([], now);
  assert.ok(emptyXml.includes("<url>"));
  assert.ok(emptyXml.includes(`${siteConfig.url}/`));
});

test("buildRobotsConfig allows crawling, disallows /api/ without blocking /search, and lists sitemaps", () => {
  const robots = buildRobotsConfig();
  const rules = Array.isArray(robots.rules) ? robots.rules[0] : robots.rules;
  assert.equal(rules.allow, "/");
  assert.deepEqual(rules.disallow, ["/api/"]);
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

test("sitemap includes published movies and celebrities, excludes drafts, and updates lastmod", () => {
  const publishedMovie: PublicMovie = {
    id: "m1",
    title: "Kalki 2898 AD",
    slug: "kalki-2898-ad",
    posterImage: { url: "https://cdn.example.com/kalki.jpg", alt: "Kalki" },
    backdropImage: { url: "", alt: "" },
    shortDescription: "Sci-fi epic.",
    fullSynopsis: "",
    releaseDate: "2024-06-27T00:00:00.000Z",
    language: "Telugu",
    genres: ["Sci-Fi"],
    runtimeMinutes: 180,
    certification: "UA",
    productionHouse: "Vyjayanthi Movies",
    budget: "",
    boxOfficeCollection: "",
    movieStatus: "Released",
    publishStatus: "published",
    cast: [],
    crew: [],
    trailerUrl: "",
    officialWebsite: "",
    gallery: [],
    isFeatured: false,
    updatedAt: "2026-12-10T10:00:00.000Z",
    relatedNews: [],
    relatedMovies: [],
  };
  const draftMovie: PublicMovie = {
    ...publishedMovie,
    id: "m2",
    slug: "draft-movie",
    publishStatus: "draft",
  };
  const publishedCeleb: PublicCelebrity = {
    id: "c1",
    fullName: "Prabhas Raju",
    displayName: "Prabhas",
    slug: "prabhas",
    profileImage: { url: "https://cdn.example.com/prabhas.jpg", alt: "Prabhas" },
    professions: ["Actor"],
    shortBiography: "Indian actor.",
    dateOfBirth: null,
    birthplace: "Hyderabad",
    height: "",
    nationality: "Indian",
    debutMovie: "",
    debutYear: null,
    socialLinks: {},
    gallery: [],
    isFeatured: false,
    publishStatus: "published",
    updatedAt: "2026-12-10T11:00:00.000Z",
    filmography: [],
    relatedNews: [],
  };
  const draftCeleb: PublicCelebrity = {
    ...publishedCeleb,
    id: "c2",
    slug: "draft-celeb",
    publishStatus: "draft",
  };

  const editedArticle = makeArticle({
    slug: "edited-story",
    updatedAt: "2026-12-11T12:30:00.000Z",
  });

  const entries = buildMainSitemapEntries(
    [editedArticle],
    [],
    [publishedMovie, draftMovie],
    [publishedCeleb, draftCeleb]
  );
  const urls = entries.map((e) => e.url);

  assert.ok(urls.includes(`${siteConfig.url}/movie/kalki-2898-ad`));
  assert.ok(!urls.includes(`${siteConfig.url}/movie/draft-movie`));
  assert.ok(urls.includes(`${siteConfig.url}/celebrity/prabhas`));
  assert.ok(!urls.includes(`${siteConfig.url}/celebrity/draft-celeb`));

  const editedEntry = entries.find(
    (e) => e.url === `${siteConfig.url}/news/edited-story`
  );
  assert.equal(
    (editedEntry?.lastModified as Date).toISOString(),
    "2026-12-11T12:30:00.000Z"
  );
});

test("buildRssFeedXml generates valid RSS 2.0 with only published articles and escaped XML", () => {
  const pub = makeArticle({
    title: 'Kalki & "Salaar" <Box Office>',
    slug: "kalki-salaar-box-office",
    publishedAt: "2026-12-10T09:00:00.000Z",
  });
  const draft = makeArticle({
    id: "a2",
    slug: "unpublished-draft",
    status: "draft" as unknown as "published",
  });

  const rss = buildRssFeedXml([pub, draft]);
  assert.ok(rss.includes('<rss version="2.0"'));
  assert.ok(rss.includes(`${siteConfig.url}/news/kalki-salaar-box-office`));
  assert.ok(
    rss.includes(`<guid isPermaLink="true">${siteConfig.url}/news/kalki-salaar-box-office</guid>`)
  );
  assert.ok(rss.includes(escapeXml('Kalki & "Salaar" <Box Office>')));
  assert.ok(!rss.includes("unpublished-draft"));
});

test("sitemap pagination helpers handle empty DB and multi-page movie/celebrity responses", async () => {
  const originalFetch = global.fetch;

  global.fetch = async (input) => {
    const url = String(input);
    const page = Number(new URL(url).searchParams.get("page") || "1");
    if (url.includes("/public/movies")) {
      return new Response(
        JSON.stringify({
          success: true,
          message: "ok",
          data: [
            {
              _id: `m${page}`,
              title: `Movie ${page}`,
              slug: `movie-${page}`,
              publishStatus: "published",
            },
          ],
          meta: { page, limit: 50, total: 2, totalPages: 2 },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    return new Response(
      JSON.stringify({
        success: true,
        message: "ok",
        data: [],
        meta: { page: 1, limit: 50, total: 0, totalPages: 0 },
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  };

  try {
    const movies = await fetchAllPublishedMoviesForSitemap();
    assert.equal(movies.length, 2);
    assert.deepEqual(
      movies.map((m) => m.slug),
      ["movie-1", "movie-2"]
    );

    const celebs = await fetchAllPublishedCelebritiesForSitemap();
    assert.equal(celebs.length, 0);
  } finally {
    global.fetch = originalFetch;
  }
});

test("revalidation helpers verify secrets, parse payloads, and collect affected paths/tags", () => {
  assert.equal(verifyRevalidationSecret("secret-123", "secret-123"), true);
  assert.equal(verifyRevalidationSecret("wrong", "secret-123"), false);
  assert.equal(verifyRevalidationSecret("", "secret-123"), false);

  assert.equal(parseRevalidationPayload({ type: "invalid" }), null);

  const parsed = parseRevalidationPayload({
    type: "news",
    slug: "new-slug",
    oldSlug: "old-slug",
    categorySlug: "telugu",
    oldCategorySlug: "tollywood",
    relatedMovieSlugs: ["kalki-2898-ad"],
    relatedCelebritySlugs: ["prabhas"],
  });
  assert.ok(parsed);

  const targets = collectRevalidationTargets(parsed);
  assert.ok(targets.paths.includes("/"));
  assert.ok(targets.paths.includes("/sitemap.xml"));
  assert.ok(targets.paths.includes("/news-sitemap.xml"));
  assert.ok(targets.paths.includes("/feed.xml"));
  assert.ok(targets.paths.includes("/news/new-slug"));
  assert.ok(targets.paths.includes("/news/old-slug"));
  assert.ok(targets.paths.includes("/category/telugu"));
  assert.ok(targets.paths.includes("/category/tollywood"));
  assert.ok(targets.paths.includes("/movie/kalki-2898-ad"));
  assert.ok(targets.paths.includes("/celebrity/prabhas"));
  assert.ok(targets.tags.includes("public-news"));
  assert.ok(targets.tags.includes("news:new-slug"));
});
