const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');

const app = require('../src/app');
const News = require('../src/models/News');
const Category = require('../src/models/Category');
const { publicNewsQuerySchema } = require('../src/validators/publicValidator');

function createNewsFindChain(rows) {
  const state = {
    selectArgs: null,
    populateArgs: [],
    sortArgs: null,
    skipVal: null,
    limitVal: null
  };

  const chain = {
    select(arg) {
      state.selectArgs = arg;
      return chain;
    },
    populate(...args) {
      state.populateArgs.push(args);
      return chain;
    },
    sort(arg) {
      state.sortArgs = arg;
      return chain;
    },
    skip(val) {
      state.skipVal = val;
      return chain;
    },
    limit(val) {
      state.limitVal = val;
      return chain;
    },
    async lean() {
      return rows;
    }
  };

  return { chain, state };
}

function createCategoryFindChain(rows) {
  const state = {
    selectArgs: null,
    sortArgs: null
  };

  const chain = {
    select(arg) {
      state.selectArgs = arg;
      return chain;
    },
    sort(arg) {
      state.sortArgs = arg;
      return chain;
    },
    async lean() {
      return rows;
    }
  };

  return { chain, state };
}

async function withTestServer(fn) {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('publicNewsQuerySchema enforces positive integers and caps limit at 50', () => {
  const valid = publicNewsQuerySchema.parse({ page: '2', limit: '200', category: 'telugu' });
  assert.equal(valid.page, 2);
  assert.equal(valid.limit, 50);
  assert.equal(valid.category, 'telugu');

  assert.throws(() => publicNewsQuerySchema.parse({ page: '0' }));
  assert.throws(() => publicNewsQuerySchema.parse({ limit: '-1' }));
  assert.throws(() => publicNewsQuerySchema.parse({ page: 'abc' }));
});

test('GET /api/public/news returns only published, non-trashed news without admin fields and supports pagination', async () => {
  const originalFind = News.find;
  const originalCount = News.countDocuments;

  let capturedFilter = null;
  let capturedState = null;

  const samplePublished = [
    {
      _id: '65f000000000000000000001',
      title: 'Published Cinema Story',
      slug: 'published-cinema-story',
      shortDescription: 'Public excerpt',
      content: '<p>Full content</p>',
      category: { _id: '65f000000000000000000010', name: 'Telugu', slug: 'telugu' },
      status: 'published',
      publishedAt: '2026-12-05T09:00:00.000Z',
      featuredImage: { url: 'https://example.com/img.jpg', alt: 'Poster' },
      seo: { metaTitle: 'Meta', metaDescription: 'Desc', focusKeyword: 'cinema', secondaryKeywords: [] },
      wordCount: 450,
      tags: ['telugu'],
      authorName: 'Desk',
      canonicalUrl: ''
    }
  ];

  News.find = (filter) => {
    capturedFilter = filter;
    const { chain, state } = createNewsFindChain(samplePublished);
    capturedState = state;
    return chain;
  };
  News.countDocuments = async () => 15;

  try {
    await withTestServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/public/news?page=2&limit=100`);
      assert.equal(res.status, 200);
      const body = await res.json();

      assert.equal(body.success, true);
      assert.deepEqual(capturedFilter.status, 'published');
      assert.deepEqual(capturedFilter.isTrashed, { $ne: true });
      assert.deepEqual(capturedState.sortArgs, { publishedAt: -1, createdAt: -1 });
      assert.equal(capturedState.skipVal, 50);
      assert.equal(capturedState.limitVal, 50);

      // Verify projection excludes admin-only fields
      assert.ok(!capturedState.selectArgs.includes('aiGeneration'));
      assert.ok(!capturedState.selectArgs.includes('scrapedArticleId'));
      assert.ok(!capturedState.selectArgs.includes('createdBy'));
      assert.ok(!capturedState.selectArgs.includes('source'));
      assert.ok(!capturedState.selectArgs.includes('isTrashed'));

      // Verify response metadata & payload
      assert.deepEqual(body.meta, {
        page: 2,
        limit: 50,
        total: 15,
        totalPages: 1
      });
      assert.equal(body.data.length, 1);
      assert.equal(body.data[0].aiGeneration, undefined);
      assert.equal(body.data[0].scrapedArticleId, undefined);
      assert.equal(body.data[0].createdBy, undefined);
    });
  } finally {
    News.find = originalFind;
    News.countDocuments = originalCount;
  }
});

test('GET /api/public/news filters by active category slug or ID and returns empty for inactive category', async () => {
  const originalFind = News.find;
  const originalCount = News.countDocuments;
  const originalCatFindOne = Category.findOne;

  const activeCategoryId = new mongoose.Types.ObjectId();
  let capturedFilter = null;

  News.find = (filter) => {
    capturedFilter = filter;
    const { chain } = createNewsFindChain([]);
    return chain;
  };
  News.countDocuments = async () => 0;

  try {
    await withTestServer(async (baseUrl) => {
      // 1. Active category by slug
      Category.findOne = (query) => {
        assert.equal(query.slug, 'telugu');
        assert.equal(query.isActive, true);
        return {
          select() {
            return this;
          },
          async lean() {
            return { _id: activeCategoryId };
          }
        };
      };

      const resActive = await fetch(`${baseUrl}/api/public/news?category=telugu`);
      assert.equal(resActive.status, 200);
      assert.equal(String(capturedFilter.category), String(activeCategoryId));

      // 2. Active category by ObjectId
      Category.findOne = (query) => {
        assert.equal(String(query._id), String(activeCategoryId));
        assert.equal(query.isActive, true);
        return {
          select() {
            return this;
          },
          async lean() {
            return { _id: activeCategoryId };
          }
        };
      };

      const resById = await fetch(
        `${baseUrl}/api/public/news?category=${activeCategoryId}`
      );
      assert.equal(resById.status, 200);
      assert.equal(String(capturedFilter.category), String(activeCategoryId));

      // 3. Inactive / non-existent category returns empty list
      Category.findOne = () => ({
        select() {
          return this;
        },
        async lean() {
          return null;
        }
      });

      const resInactive = await fetch(`${baseUrl}/api/public/news?category=inactive-cat`);
      assert.equal(resInactive.status, 200);
      const inactiveBody = await resInactive.json();
      assert.deepEqual(inactiveBody.data, []);
      assert.equal(inactiveBody.meta.total, 0);
    });
  } finally {
    News.find = originalFind;
    News.countDocuments = originalCount;
    Category.findOne = originalCatFindOne;
  }
});

test('GET /api/public/news rejects invalid query parameters and blocks write methods', async () => {
  await withTestServer(async (baseUrl) => {
    const badQuery = await fetch(`${baseUrl}/api/public/news?page=invalid`);
    assert.equal(badQuery.status, 400);
    const badBody = await badQuery.json();
    assert.equal(badBody.success, false);

    const writeAttempt = await fetch(`${baseUrl}/api/public/news`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Unauthorized' })
    });
    assert.equal(writeAttempt.status, 404);
  });
});

test('GET /api/public/categories returns only active categories sorted alphabetically', async () => {
  const originalCatFind = Category.find;
  let capturedQuery = null;
  let capturedState = null;

  const sampleCategories = [
    { _id: '1', name: 'Bollywood', slug: 'bollywood', description: 'Hindi cinema' },
    { _id: '2', name: 'Telugu', slug: 'telugu', description: 'Tollywood updates' }
  ];

  Category.find = (query) => {
    capturedQuery = query;
    const { chain, state } = createCategoryFindChain(sampleCategories);
    capturedState = state;
    return chain;
  };

  try {
    await withTestServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/public/categories`);
      assert.equal(res.status, 200);
      const body = await res.json();

      assert.equal(body.success, true);
      assert.deepEqual(capturedQuery, { isActive: true });
      assert.deepEqual(capturedState.sortArgs, { name: 1 });
      assert.equal(capturedState.selectArgs, '_id name slug description');
      assert.equal(body.data.length, 2);
      assert.equal(body.data[0].name, 'Bollywood');
    });
  } finally {
    Category.find = originalCatFind;
  }
});

test('GET /api/public/news/:slug returns published article without admin fields and 404 for missing/unpublished', async () => {
  const originalFindOne = News.findOne;
  let capturedQuery = null;
  let capturedSelect = null;

  const sampleArticle = {
    _id: '65f000000000000000000001',
    title: 'Prabhas Upcoming Movie Update',
    slug: 'prabhas-upcoming-movie-update',
    shortDescription: 'Latest update',
    content: '<h2>Plot Overview</h2><p>Details here.</p>',
    category: { _id: '65f000000000000000000010', name: 'Tollywood', slug: 'tollywood' },
    status: 'published',
    publishedAt: '2026-12-05T09:00:00.000Z',
    featuredImage: { url: 'https://example.com/poster.jpg', alt: 'Poster' },
    seo: { metaTitle: 'Prabhas Update', metaDescription: 'Desc', focusKeyword: 'Prabhas', secondaryKeywords: [] },
    wordCount: 420,
    tags: ['prabhas'],
    authorName: 'Dakshin Desk',
    canonicalUrl: ''
  };

  News.findOne = (query) => {
    capturedQuery = query;
    return {
      select(arg) {
        capturedSelect = arg;
        return this;
      },
      populate() {
        return this;
      },
      async lean() {
        if (query.slug === 'prabhas-upcoming-movie-update') {
          return sampleArticle;
        }
        return null;
      }
    };
  };

  try {
    await withTestServer(async (baseUrl) => {
      const okRes = await fetch(`${baseUrl}/api/public/news/Prabhas-Upcoming-Movie-Update`);
      assert.equal(okRes.status, 200);
      const okBody = await okRes.json();

      assert.equal(okBody.success, true);
      assert.equal(capturedQuery.slug, 'prabhas-upcoming-movie-update');
      assert.equal(capturedQuery.status, 'published');
      assert.deepEqual(capturedQuery.isTrashed, { $ne: true });
      assert.ok(!capturedSelect.includes('aiGeneration'));
      assert.ok(!capturedSelect.includes('createdBy'));
      assert.equal(okBody.data.slug, 'prabhas-upcoming-movie-update');

      const missingRes = await fetch(`${baseUrl}/api/public/news/nonexistent-or-draft-slug`);
      assert.equal(missingRes.status, 404);
      const missingBody = await missingRes.json();
      assert.equal(missingBody.success, false);
    });
  } finally {
    News.findOne = originalFindOne;
  }
});

test('GET /api/public/news?q= builds safe multi-field regex search, enforces published/non-trashed, and supports pagination', async () => {
  const originalFind = News.find;
  const originalCount = News.countDocuments;
  const originalCatFind = Category.find;

  let capturedFilter = null;
  let capturedState = null;

  Category.find = () => ({
    select() {
      return this;
    },
    async lean() {
      return [{ _id: '65f000000000000000000099' }];
    }
  });

  News.find = (filter) => {
    capturedFilter = filter;
    const { chain, state } = createNewsFindChain([
      {
        _id: '65f000000000000000000002',
        title: 'Prabhas Upcoming Film',
        slug: 'prabhas-upcoming-film',
        shortDescription: 'Summary',
        content: '<p>Full content</p>',
        category: { _id: '65f000000000000000000099', name: 'Tollywood', slug: 'tollywood' },
        status: 'published',
        publishedAt: '2026-12-05T09:00:00.000Z',
        tags: ['prabhas'],
        seo: { focusKeyword: 'Prabhas', secondaryKeywords: ['Kalki'] }
      }
    ]);
    capturedState = state;
    return chain;
  };
  News.countDocuments = async () => 12;

  try {
    await withTestServer(async (baseUrl) => {
      // 1. Valid multi-field search with whitespace normalization & special chars
      const res = await fetch(
        `${baseUrl}/api/public/news?q=${encodeURIComponent('  Prabhas.*(2026)  ')}&page=2&limit=5`
      );
      assert.equal(res.status, 200);
      const body = await res.json();

      assert.equal(body.success, true);
      assert.equal(capturedFilter.status, 'published');
      assert.deepEqual(capturedFilter.isTrashed, { $ne: true });
      assert.ok(Array.isArray(capturedFilter.$or));

      // Check all searchable fields are included
      const orKeys = capturedFilter.$or.flatMap((clause) => Object.keys(clause));
      assert.ok(orKeys.includes('title'));
      assert.ok(orKeys.includes('shortDescription'));
      assert.ok(orKeys.includes('content'));
      assert.ok(orKeys.includes('tags'));
      assert.ok(orKeys.includes('seo.focusKeyword'));
      assert.ok(orKeys.includes('seo.secondaryKeywords'));
      assert.ok(orKeys.includes('category'));

      // Check regex is case-insensitive and special chars are escaped
      const titleRegex = capturedFilter.$or.find((c) => c.title).title;
      assert.equal(titleRegex.flags, 'i');
      assert.ok(titleRegex.test('prabhas.*(2026) update'));
      assert.ok(!titleRegex.test('prabhasXXXX2026'));

      assert.equal(capturedState.skipVal, 5);
      assert.equal(capturedState.limitVal, 5);
      assert.deepEqual(body.meta, {
        page: 2,
        limit: 5,
        total: 12,
        totalPages: 3
      });

      // 2. Too-short query (< 2 chars) returns empty without hitting News.find
      capturedFilter = null;
      const shortRes = await fetch(`${baseUrl}/api/public/news?q=a`);
      assert.equal(shortRes.status, 200);
      const shortBody = await shortRes.json();
      assert.deepEqual(shortBody.data, []);
      assert.equal(shortBody.meta.total, 0);
      assert.equal(capturedFilter, null);

      // 3. Too-long query (> 100 chars) returns 400 validation error
      const longQuery = 'a'.repeat(101);
      const longRes = await fetch(`${baseUrl}/api/public/news?q=${longQuery}`);
      assert.equal(longRes.status, 400);
    });
  } finally {
    News.find = originalFind;
    News.countDocuments = originalCount;
    Category.find = originalCatFind;
  }
});
