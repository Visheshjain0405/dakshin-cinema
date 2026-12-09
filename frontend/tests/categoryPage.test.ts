import test from "node:test";
import assert from "node:assert/strict";
import { EDITORIAL_CATEGORIES, resolveCategory } from "../config/categories";
import { primaryNavigation } from "../config/navigation";
import { getCategoryPageData } from "../lib/api";
import {
  buildCategoryBreadcrumbJsonLd,
  buildCategoryMetadata,
} from "../lib/categorySeo";
import type { CategorySummary } from "../types";

const SAMPLE_BACKEND_CATEGORIES: CategorySummary[] = [
  { _id: "1", name: "Tollywood", slug: "tollywood", description: "Telugu cinema" },
  { _id: "2", name: "Kollywood", slug: "kollywood", description: "Tamil cinema" },
  { _id: "3", name: "Mollywood", slug: "mollywood", description: "Malayalam cinema" },
  { _id: "4", name: "Sandalwood", slug: "sandalwood", description: "Kannada cinema" },
];

test("resolveCategory maps frontend slugs and backend aliases accurately", () => {
  const telugu = resolveCategory("telugu", SAMPLE_BACKEND_CATEGORIES);
  assert.equal(telugu.isKnown, true);
  assert.equal(telugu.backendExists, true);
  assert.equal(telugu.canonicalSlug, "telugu");
  assert.equal(telugu.querySlug, "tollywood");
  assert.equal(telugu.name, "Telugu Cinema");

  const kollywood = resolveCategory("kollywood", SAMPLE_BACKEND_CATEGORIES);
  assert.equal(kollywood.isKnown, true);
  assert.equal(kollywood.canonicalSlug, "tamil");
  assert.equal(kollywood.querySlug, "kollywood");
});

test("resolveCategory handles configured-but-missing and unknown slugs", () => {
  const reviews = resolveCategory("reviews", SAMPLE_BACKEND_CATEGORIES);
  assert.equal(reviews.isKnown, true);
  assert.equal(reviews.backendExists, false);
  assert.equal(reviews.canonicalSlug, "reviews");
  assert.equal(reviews.querySlug, undefined);

  const unknown = resolveCategory("nonexistent-section", SAMPLE_BACKEND_CATEGORIES);
  assert.equal(unknown.isKnown, false);
  assert.equal(unknown.backendExists, false);
});

test("getCategoryPageData queries backend with mapped slug, supports pagination, and handles empty categories", async () => {
  const originalFetch = global.fetch;
  const requestedUrls: string[] = [];

  global.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    requestedUrls.push(url);

    if (url.includes("/public/categories")) {
      return new Response(
        JSON.stringify({
          success: true,
          message: "Categories fetched",
          data: SAMPLE_BACKEND_CATEGORIES,
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    }

    if (url.includes("/public/news")) {
      return new Response(
        JSON.stringify({
          success: true,
          message: "Published news fetched",
          data: [
            {
              _id: "n1",
              title: "Telugu Cinema Update",
              slug: "telugu-cinema-update",
              shortDescription: "Summary",
              content: "<p>Full body</p>",
              category: { _id: "1", name: "Tollywood", slug: "tollywood" },
              status: "published",
              publishedAt: "2026-12-05T09:00:00.000Z",
              wordCount: 400,
              isTrashed: false,
            },
          ],
          meta: { page: 2, limit: 10, total: 11, totalPages: 2 },
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    }

    return new Response(JSON.stringify({ success: false, message: "Not found" }), {
      status: 404,
      headers: { "content-type": "application/json" },
    });
  }) as typeof fetch;

  try {
    const page2 = await getCategoryPageData("telugu", 2, 10);
    assert.equal(page2.error, null);
    assert.equal(page2.resolved.querySlug, "tollywood");
    assert.equal(page2.articles.length, 1);
    assert.deepEqual(page2.meta, { page: 2, limit: 10, total: 11, totalPages: 2 });
    assert.ok(
      requestedUrls.some(
        (u) => u.includes("category=tollywood") && u.includes("page=2") && u.includes("limit=10")
      )
    );

    const missingInBackend = await getCategoryPageData("reviews", 1, 10);
    assert.equal(missingInBackend.error, null);
    assert.equal(missingInBackend.resolved.isKnown, true);
    assert.equal(missingInBackend.resolved.backendExists, false);
    assert.equal(missingInBackend.articles.length, 0);
  } finally {
    global.fetch = originalFetch;
  }
});

test("primaryNavigation includes all seven required category links", () => {
  const navHrefs = new Set(primaryNavigation.map((item) => item.href));
  for (const cat of EDITORIAL_CATEGORIES) {
    assert.ok(
      navHrefs.has(`/category/${cat.slug}`),
      `Missing navigation link for /category/${cat.slug}`
    );
  }
});

test("buildCategoryMetadata and buildCategoryBreadcrumbJsonLd generate unique SEO metadata", () => {
  const seenTitles = new Set<string>();
  const seenDescriptions = new Set<string>();

  for (const cat of EDITORIAL_CATEGORIES) {
    const resolved = resolveCategory(cat.slug, SAMPLE_BACKEND_CATEGORIES);
    const meta1 = buildCategoryMetadata(resolved, 1);
    const meta2 = buildCategoryMetadata(resolved, 2);

    assert.ok(typeof meta1.title === "string");
    assert.ok(typeof meta1.description === "string");
    assert.ok(!seenTitles.has(meta1.title as string));
    assert.ok(!seenDescriptions.has(meta1.description as string));
    seenTitles.add(meta1.title as string);
    seenDescriptions.add(meta1.description as string);

    assert.ok(String(meta2.title).includes("Page 2"));
    assert.ok(String(meta2.alternates?.canonical).includes(`?page=2`));

    const jsonLd = buildCategoryBreadcrumbJsonLd(resolved);
    assert.equal(jsonLd["@type"], "BreadcrumbList");
    assert.equal(jsonLd.itemListElement.length, 2);
    assert.equal(jsonLd.itemListElement[1].name, resolved.name);
  }
});
