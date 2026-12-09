import test from "node:test";
import assert from "node:assert/strict";
import { primaryNavigation } from "../config/navigation";
import {
  ApiClientError,
  fetchPublicCelebrityBySlug,
  fetchPublicMovieBySlug,
  normalizePublicCelebrity,
  normalizePublicMovie,
} from "../lib/api";
import {
  buildCelebrityJsonLd,
  buildCelebrityMetadata,
  buildMovieJsonLd,
  buildMovieMetadata,
} from "../lib/cinemaSeo";
import { buildMainSitemapEntries } from "../lib/sitemap";

test("primaryNavigation includes /movies and /celebrities", () => {
  const hrefs = new Set(primaryNavigation.map((i) => i.href));
  assert.ok(hrefs.has("/movies"));
  assert.ok(hrefs.has("/celebrities"));
});

test("normalizePublicCelebrity handles missing optional fields, filmography, and relatedNews", () => {
  const celeb = normalizePublicCelebrity({
    _id: "c1",
    fullName: "Prabhas Raju",
    displayName: "Prabhas",
    slug: "prabhas",
    professions: ["Actor"],
    shortBiography: "Indian actor.",
    filmography: [
      {
        _id: "m1",
        title: "Kalki 2898 AD",
        slug: "kalki-2898-ad",
        language: "Telugu",
        movieStatus: "Released",
        characterName: "Bhairava",
        roleType: "Lead",
      },
    ],
    relatedNews: [
      {
        _id: "n1",
        title: "Published News",
        slug: "published-news",
        status: "published",
      },
      {
        _id: "n2",
        title: "Draft News",
        slug: "draft-news",
        status: "draft",
      },
    ],
  });

  assert.equal(celeb.profileImage, null);
  assert.equal(celeb.filmography.length, 1);
  assert.equal(celeb.filmography[0].characterName, "Bhairava");
  assert.equal(celeb.relatedNews.length, 1);
  assert.equal(celeb.relatedNews[0].slug, "published-news");
});

test("normalizePublicMovie filters null cast/crew and preserves editorial rating", () => {
  const movie = normalizePublicMovie({
    _id: "m1",
    title: "Kalki 2898 AD",
    slug: "kalki-2898-ad",
    language: "Telugu",
    movieStatus: "Released",
    cast: [
      {
        celebrity: {
          _id: "c1",
          displayName: "Prabhas",
          slug: "prabhas",
          professions: ["Actor"],
        },
        characterName: "Bhairava",
        castOrder: 1,
        roleType: "Lead",
      },
      {
        celebrity: null,
        characterName: "Unpublished",
        castOrder: 2,
        roleType: "Supporting",
      },
    ],
    rating: { value: 8, scale: 10, sourceType: "Editorial", ratingCount: 1 },
  });

  assert.equal(movie.cast.length, 1);
  assert.equal(movie.cast[0].celebrity.slug, "prabhas");
  assert.equal(movie.rating?.sourceType, "Editorial");
  assert.equal(movie.rating?.value, 8);
});

test("fetchPublicCelebrityBySlug and fetchPublicMovieBySlug return null on 404 and throw on 500", async () => {
  const originalFetch = global.fetch;

  global.fetch = (async () =>
    new Response(JSON.stringify({ success: false, message: "Not found" }), {
      status: 404,
      headers: { "content-type": "application/json" },
    })) as typeof fetch;

  try {
    assert.equal(await fetchPublicCelebrityBySlug("missing-celeb"), null);
    assert.equal(await fetchPublicMovieBySlug("missing-movie"), null);

    global.fetch = (async () =>
      new Response(JSON.stringify({ success: false, message: "Server error" }), {
        status: 500,
        headers: { "content-type": "application/json" },
      })) as typeof fetch;

    await assert.rejects(
      () => fetchPublicMovieBySlug("err-movie"),
      (err: unknown) => err instanceof ApiClientError && err.status === 500
    );
  } finally {
    global.fetch = originalFetch;
  }
});

test("buildCelebrityMetadata, buildMovieMetadata, JSON-LD, and sitemap entries work accurately", () => {
  const celeb = normalizePublicCelebrity({
    _id: "c1",
    fullName: "Prabhas Raju",
    displayName: "Prabhas",
    slug: "prabhas",
    professions: ["Actor"],
    shortBiography: "Indian actor.",
    seo: { canonicalUrl: "https://external-spam.com/fake" },
  });

  const celebMeta = buildCelebrityMetadata(celeb);
  assert.ok(String(celebMeta.alternates?.canonical).endsWith("/celebrity/prabhas"));
  const { personSchema } = buildCelebrityJsonLd(celeb);
  assert.equal(personSchema["@type"], "Person");
  assert.equal(personSchema.name, "Prabhas");

  const movie = normalizePublicMovie({
    _id: "m1",
    title: "Kalki 2898 AD",
    slug: "kalki-2898-ad",
    language: "Telugu",
    movieStatus: "Released",
    releaseDate: "2024-06-27T00:00:00.000Z",
    runtimeMinutes: 181,
    crew: [
      {
        celebrity: {
          _id: "c2",
          displayName: "Nag Ashwin",
          slug: "nag-ashwin",
        },
        department: "Director",
      },
    ],
  });

  const movieMeta = buildMovieMetadata(movie);
  assert.ok(String(movieMeta.alternates?.canonical).endsWith("/movie/kalki-2898-ad"));
  const { movieSchema } = buildMovieJsonLd(movie);
  assert.equal(movieSchema["@type"], "Movie");
  assert.equal(movieSchema.duration, "PT181M");
  assert.equal((movieSchema as Record<string, unknown>).aggregateRating, undefined);

  const sitemapUrls = buildMainSitemapEntries([], [], [movie], [celeb]).map(
    (e) => e.url
  );
  assert.ok(sitemapUrls.some((u) => u.endsWith("/movies")));
  assert.ok(sitemapUrls.some((u) => u.endsWith("/celebrities")));
  assert.ok(sitemapUrls.some((u) => u.endsWith("/movie/kalki-2898-ad")));
  assert.ok(sitemapUrls.some((u) => u.endsWith("/celebrity/prabhas")));
});
