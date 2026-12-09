import test from "node:test";
import assert from "node:assert/strict";
import { processArticleHtml, sanitizeArticleBodyHtml } from "../lib/articleHtml";
import {
  buildArticleJsonLd,
  buildArticleMetadata,
  safeSerializeJsonLd,
} from "../lib/articleSeo";
import { getRelatedArticles, normalizeNewsArticle } from "../lib/api";
import type { BackendNewsArticle, NewsArticle } from "../types";

function makeArticle(overrides: Partial<NewsArticle> = {}): NewsArticle {
  return {
    id: "art-1",
    title: "Prabhas Upcoming Movie Update",
    slug: "prabhas-upcoming-movie-update",
    excerpt: "Short editorial summary of the upcoming film.",
    content: "<h2>First Look</h2><p>Details here.</p><h3>Cast</h3><p>More details.</p>",
    categoryName: "Telugu",
    categorySlug: "telugu",
    image: {
      url: "https://example.com/poster.jpg",
      alt: "Film poster",
    },
    author: "Dakshin Desk",
    publishedAt: "2026-12-05T09:00:00.000Z",
    updatedAt: "2026-12-05T10:00:00.000Z",
    readTime: "4 min read",
    tags: ["prabhas", "tollywood"],
    status: "published",
    ...overrides,
  };
}

test("sanitizeArticleBodyHtml strips XSS payloads and keeps safe semantic HTML", () => {
  const malicious = `
    <nav data-toc="true"><ul><li>Old TOC</li></ul></nav>
    <h2>Story Overview</h2>
    <p style="color:red" onclick="alert(1)">Safe paragraph with <strong onmouseover="evil()">bold</strong>.</p>
    <script>alert('xss')</script>
    <iframe src="https://evil.example/embed"></iframe>
    <svg onload="alert(1)"></svg>
    <a href="javascript:alert(1)">Bad Link</a>
    <a href="https://external.example.com/news">External Link</a>
    <img src="https://cdn.example.com/still.jpg" onerror="alert(1)" alt="Still" />
    <table><thead><tr><th>Actor</th></tr></thead><tbody><tr><td>Lead</td></tr></tbody></table>
  `;

  const clean = sanitizeArticleBodyHtml(malicious);

  assert.ok(!clean.includes("<script"));
  assert.ok(!clean.includes("<iframe"));
  assert.ok(!clean.includes("<svg"));
  assert.ok(!clean.includes("onclick"));
  assert.ok(!clean.includes("onmouseover"));
  assert.ok(!clean.includes("onerror"));
  assert.ok(!clean.includes("javascript:"));
  assert.ok(!clean.includes('style="'));
  assert.ok(!clean.includes("Old TOC"));

  assert.ok(clean.includes("<h2>Story Overview</h2>"));
  assert.ok(clean.includes("<strong>bold</strong>"));
  assert.ok(clean.includes('rel="noopener noreferrer"'));
  assert.ok(clean.includes('target="_blank"'));
  assert.ok(clean.includes("<table>"));
  assert.ok(clean.includes('loading="lazy"'));
});

test("processArticleHtml generates unique TOC IDs and hides TOC when fewer than 2 headings", () => {
  const htmlWithDuplicates = `
    <h2>Box Office</h2>
    <p>Day 1 numbers.</p>
    <h3>Regional Split</h3>
    <p>Details.</p>
    <h2>Box Office</h2>
    <p>Day 2 numbers.</p>
  `;

  const result = processArticleHtml(htmlWithDuplicates);
  assert.equal(result.headings.length, 3);
  assert.deepEqual(
    result.headings.map((h) => h.id),
    ["box-office", "regional-split", "box-office-2"]
  );
  assert.equal(result.headings[1].level, 3);
  assert.ok(result.sanitizedHtml.includes('<h2 id="box-office">'));
  assert.ok(result.sanitizedHtml.includes('<h2 id="box-office-2">'));

  const shortArticle = processArticleHtml("<h2>Only One Heading</h2><p>Short text.</p>");
  assert.equal(shortArticle.headings.length, 0);
});

test("normalizeNewsArticle accepts published articles and rejects draft or trashed items", () => {
  const publishedRaw: BackendNewsArticle = {
    _id: "1",
    title: "Published Title",
    slug: "published-title",
    status: "published",
    isTrashed: false,
    content: "<p>Body</p>",
  };
  assert.equal(normalizeNewsArticle(publishedRaw)?.slug, "published-title");

  const draftRaw: BackendNewsArticle = { ...publishedRaw, status: "draft" };
  assert.equal(normalizeNewsArticle(draftRaw), null);

  const trashedRaw: BackendNewsArticle = { ...publishedRaw, isTrashed: true };
  assert.equal(normalizeNewsArticle(trashedRaw), null);
});

test("getRelatedArticles prioritizes same category and shared tags and excludes current article", () => {
  const current = makeArticle({
    id: "curr",
    slug: "curr",
    categorySlug: "telugu",
    tags: ["prabhas", "action"],
  });

  const candidates: NewsArticle[] = [
    current,
    makeArticle({ id: "other-cat", slug: "other-cat", categorySlug: "tamil", tags: [] }),
    makeArticle({
      id: "same-cat-tag",
      slug: "same-cat-tag",
      categorySlug: "telugu",
      tags: ["prabhas"],
    }),
    makeArticle({
      id: "same-cat-only",
      slug: "same-cat-only",
      categorySlug: "telugu",
      tags: [],
    }),
    makeArticle({
      id: "tag-match",
      slug: "tag-match",
      categorySlug: "ott",
      tags: ["action"],
    }),
  ];

  const related = getRelatedArticles(current, candidates, 4);
  assert.equal(related.length, 4);
  assert.ok(!related.some((a) => a.id === "curr"));
  assert.equal(related[0].id, "same-cat-tag");
  assert.equal(related[1].id, "same-cat-only");
  assert.equal(related[2].id, "tag-match");
});

test("buildArticleMetadata and buildArticleJsonLd fall back to headline/excerpt and escape script tags", () => {
  const article = makeArticle({ seo: undefined, canonicalUrl: undefined });
  const metadata = buildArticleMetadata(article);

  assert.equal(metadata.title, article.title);
  assert.equal(metadata.description, article.excerpt);
  assert.ok(String(metadata.alternates?.canonical).endsWith(`/news/${article.slug}`));

  const { newsArticleSchema, breadcrumbSchema } = buildArticleJsonLd(article);
  assert.equal(newsArticleSchema["@type"], "NewsArticle");
  assert.equal(newsArticleSchema.headline, article.title);
  assert.equal(breadcrumbSchema["@type"], "BreadcrumbList");
  assert.equal(breadcrumbSchema.itemListElement.length, 3);

  const serialized = safeSerializeJsonLd({ text: "</script><script>alert(1)</script>" });
  assert.ok(!serialized.includes("</script>"));
  assert.ok(serialized.includes("\\u003c/script\\u003e"));
});
