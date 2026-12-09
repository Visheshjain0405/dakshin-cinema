import test from "node:test";
import assert from "node:assert/strict";
import {
  apiFetch,
  ApiClientError,
  fetchSearchSuggestions,
  getSearchPageData,
  normalizeSearchQuery,
} from "../lib/api";
import { buildSearchMetadata } from "../lib/searchSeo";
import { buildPaginationHref } from "../lib/utils";

test("normalizeSearchQuery trims and collapses repeated whitespace", () => {
  assert.equal(normalizeSearchQuery("   Prabhas   Kalki  "), "Prabhas Kalki");
  assert.equal(normalizeSearchQuery("   "), "");
  assert.equal(normalizeSearchQuery(undefined), "");
});

test("getSearchPageData skips fetch for empty or <2 char queries and normalizes valid responses", async () => {
  const originalFetch = global.fetch;
  let fetchCalled = 0;

  global.fetch = (async (input: RequestInfo | URL) => {
    fetchCalled += 1;
    const url = String(input);
    assert.ok(url.includes("q=Prabhas"));

    return new Response(
      JSON.stringify({
        success: true,
        message: "Published news fetched",
        data: [
          {
            _id: "pub-1",
            title: "Prabhas Action Film",
            slug: "prabhas-action-film",
            shortDescription: "Summary",
            content: "<p>Full body</p>",
            category: { _id: "1", name: "Tollywood", slug: "tollywood" },
            status: "published",
            publishedAt: "2026-12-05T09:00:00.000Z",
            isTrashed: false,
          },
          {
            _id: "draft-1",
            title: "Unpublished Draft",
            slug: "unpublished-draft",
            status: "draft",
            isTrashed: false,
          },
        ],
        meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
      }),
      { status: 200, headers: { "content-type": "application/json" } }
    );
  }) as typeof fetch;

  try {
    const emptyResult = await getSearchPageData("", 1, 10);
    assert.equal(emptyResult.articles.length, 0);
    assert.equal(fetchCalled, 0);

    const shortResult = await getSearchPageData("p", 1, 10);
    assert.equal(shortResult.articles.length, 0);
    assert.equal(fetchCalled, 0);

    const validResult = await getSearchPageData("  Prabhas  ", 1, 10);
    assert.equal(fetchCalled, 1);
    assert.equal(validResult.error, null);
    assert.equal(validResult.query, "Prabhas");
    assert.equal(validResult.articles.length, 1);
    assert.equal(validResult.articles[0].slug, "prabhas-action-film");
  } finally {
    global.fetch = originalFetch;
  }
});

test("getSearchPageData returns graceful error state when API fails", async () => {
  const originalFetch = global.fetch;

  global.fetch = (async () =>
    new Response(
      JSON.stringify({ success: false, message: "Service unavailable" }),
      { status: 503, headers: { "content-type": "application/json" } }
    )) as typeof fetch;

  try {
    const result = await getSearchPageData("prabhas", 1, 10);
    assert.equal(result.articles.length, 0);
    assert.deepEqual(result.error, {
      message: "Service unavailable",
      status: 503,
    });
  } finally {
    global.fetch = originalFetch;
  }
});

test("fetchSearchSuggestions skips short queries and fetches suggestions from /api/search", async () => {
  const originalFetch = global.fetch;
  let calledUrl = "";

  global.fetch = (async (input: RequestInfo | URL) => {
    calledUrl = String(input);
    return new Response(
      JSON.stringify({
        success: true,
        data: [
          {
            id: "s1",
            title: "Prabhas Teaser",
            slug: "prabhas-teaser",
            excerpt: "Excerpt",
            content: "",
            categoryName: "Tollywood",
            categorySlug: "tollywood",
            image: null,
            author: "Desk",
            publishedAt: "2026-12-05T09:00:00.000Z",
            readTime: "3 min read",
            tags: [],
            status: "published",
          },
        ],
      }),
      { status: 200, headers: { "content-type": "application/json" } }
    );
  }) as typeof fetch;

  try {
    const skipped = await fetchSearchSuggestions("a");
    assert.equal(skipped.length, 0);
    assert.equal(calledUrl, "");

    const suggestions = await fetchSearchSuggestions("  prabhas ");
    assert.equal(calledUrl, "/api/search?q=prabhas&limit=5");
    assert.equal(suggestions.length, 1);
    assert.equal(suggestions[0].slug, "prabhas-teaser");
  } finally {
    global.fetch = originalFetch;
  }
});

test("buildPaginationHref preserves search query across pages", () => {
  assert.equal(
    buildPaginationHref("/search", 1, { q: "prabhas" }),
    "/search?q=prabhas"
  );
  assert.equal(
    buildPaginationHref("/search", 2, { q: "prabhas" }),
    "/search?q=prabhas&page=2"
  );
});

test("buildSearchMetadata sets query-aware title, canonical URL, and noindex, follow", () => {
  const emptyMeta = buildSearchMetadata("", 1);
  assert.equal(emptyMeta.title, "Search Cinema News");
  assert.deepEqual(emptyMeta.robots, { index: false, follow: true });

  const queryMeta = buildSearchMetadata("Prabhas", 2);
  assert.equal(queryMeta.title, 'Search: "Prabhas" — Page 2');
  assert.ok(String(queryMeta.description).includes("Prabhas"));
  assert.ok(String(queryMeta.alternates?.canonical).endsWith("/search?q=Prabhas&page=2"));
  assert.deepEqual(queryMeta.robots, { index: false, follow: true });
});

test("apiFetch safely handles empty response body and invalid JSON without throwing SyntaxError", async () => {
  const originalFetch = global.fetch;

  try {
    global.fetch = (async () =>
      new Response("", {
        status: 200,
        headers: { "content-type": "application/json" },
      })) as typeof fetch;

    await assert.rejects(
      () => apiFetch("/public/news"),
      (err: unknown) => {
        assert.ok(err instanceof ApiClientError);
        assert.ok(err.message.includes("Empty or invalid API response"));
        assert.ok(err.message.includes("/public/news"));
        return true;
      }
    );

    global.fetch = (async () =>
      new Response("{truncated", {
        status: 502,
        headers: { "content-type": "application/json" },
      })) as typeof fetch;

    await assert.rejects(
      () => apiFetch("/public/news"),
      (err: unknown) => {
        assert.ok(err instanceof ApiClientError);
        assert.equal(err.status, 502);
        assert.ok(err.message.includes("Invalid JSON response"));
        return true;
      }
    );
  } finally {
    global.fetch = originalFetch;
  }
});
