const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

const Telugu123Adapter = require('../src/scrapers/adapters/123TeluguAdapter');
const app = require('../src/app');

const FIXTURES_DIR = path.join(__dirname, 'fixtures');
const robotsFixture = fs.readFileSync(path.join(FIXTURES_DIR, 'robots.txt'), 'utf8');
const feedFixture = fs.readFileSync(path.join(FIXTURES_DIR, 'feed.xml'), 'utf8');
const sitemapFixture = fs.readFileSync(path.join(FIXTURES_DIR, 'sitemap-news.xml'), 'utf8');
const ampFixture = fs.readFileSync(path.join(FIXTURES_DIR, 'amp-article.html'), 'utf8');

test('URL normalization strips tracking params, AMP markers, and hashes', () => {
  const adapter = new Telugu123Adapter();

  assert.equal(
    adapter.normalizeUrl(
      'https://www.123telugu.com/mnews/sample-story.html?utm_source=rss&amp=1#respond'
    ),
    'https://www.123telugu.com/mnews/sample-story.html'
  );

  assert.equal(
    adapter.normalizeUrl('https://WWW.123TELUGU.COM/mnews/sample-story/amp/'),
    'https://www.123telugu.com/mnews/sample-story'
  );
});

test('robots.txt parser enforces 10-second crawl delay and verifies feed permission', () => {
  const adapter = new Telugu123Adapter();
  const rules = adapter.parseRobotsTxt(robotsFixture);

  assert.equal(rules.crawlDelaySec, 10);
  assert.equal(rules.feedAllowed, true);
  assert.ok(rules.allowedPaths.includes('/feed/'));
  assert.ok(rules.disallowedPaths.includes('/wp-admin/'));
});

test('Feed discovery extracts metadata, cleans WordPress footer, and handles missing fields', () => {
  const adapter = new Telugu123Adapter();
  const items = adapter.parseFeedXml(feedFixture, 15);

  // Gallery and /telugu/ entries should be skipped -> 2 items remain
  assert.equal(items.length, 2);

  const first = items[0];
  assert.equal(first.sourceName, '123Telugu');
  assert.equal(
    first.originalUrl,
    'https://www.123telugu.com/mnews/chiranjeevis-megaverse-shows-success-depends-on-first-episode-avd.html'
  );
  assert.match(first.title, /Megaverse/);
  assert.equal(first.author, '123telugu');
  assert.equal(
    first.featuredImage.url,
    'https://cdn.123telugu.com/content/wp-content/uploads/2026/11/Megaverse.webp'
  );
  assert.ok(first.publishedAt instanceof Date);
  assert.ok(!first.shortDescription.includes('first appeared on'));

  // Missing image & date handled gracefully
  const second = items[1];
  assert.equal(second.title, 'Missing Image And Date Article');
  assert.equal(second.featuredImage.url, '');
  assert.equal(second.publishedAt, null);
});

test('Sitemap discovery extracts canonical URLs and skips gallery URLs', () => {
  const adapter = new Telugu123Adapter();
  const entries = adapter.parseNewsSitemapXml(sitemapFixture, 15);

  assert.equal(entries.length, 1);
  assert.equal(
    entries[0].originalUrl,
    'https://www.123telugu.com/mnews/chiranjeevis-megaverse-shows-success-depends-on-first-episode-avd.html'
  );
  assert.ok(entries[0].publishedAt instanceof Date);
});

test('AMP HTML metadata extraction parses JSON-LD, Open Graph, and canonical link', () => {
  const adapter = new Telugu123Adapter();
  const extracted = adapter.extractMetadataFromAmpHtml(
    ampFixture,
    'https://www.123telugu.com/mnews/chiranjeevis-megaverse-shows-success-depends-on-first-episode-avd.html?amp'
  );

  assert.equal(
    extracted.originalUrl,
    'https://www.123telugu.com/mnews/chiranjeevis-megaverse-shows-success-depends-on-first-episode-avd.html'
  );
  assert.equal(extracted.author, '123telugu');
  assert.equal(
    extracted.featuredImage.url,
    'https://cdn.123telugu.com/content/wp-content/uploads/2026/11/Megaverse.webp'
  );
  assert.ok(extracted.publishedAt instanceof Date);
});

test('Stops immediately on HTTP 403 or 429 without retrying or bypassing', async () => {
  let callCount = 0;
  const mockHttp = {
    get: async () => {
      callCount += 1;
      const err = new Error('Forbidden');
      err.response = { status: 403 };
      throw err;
    }
  };

  const adapter = new Telugu123Adapter({ httpClient: mockHttp });
  await assert.rejects(
    () => adapter.throttledGet('https://www.123telugu.com/feed/', { retries: 2 }),
    (err) => err.code === 'ACCESS_RESTRICTED' && err.httpStatus === 403
  );
  assert.equal(callCount, 1);
});

test('Throttling enforces minimum crawl-delay between consecutive requests', async () => {
  const mockHttp = {
    get: async (url) => {
      if (url.endsWith('/robots.txt')) return { data: robotsFixture };
      return { data: feedFixture };
    }
  };

  const adapter = new Telugu123Adapter({ httpClient: mockHttp });
  // Simulate a recent request 9.85s ago so test only waits ~150ms while verifying 10s rule
  adapter.lastRequestAt = Date.now() - 9850;
  const start = Date.now();
  await adapter.throttledGet('https://www.123telugu.com/feed/');
  const elapsed = Date.now() - start;

  assert.ok(elapsed >= 120, `Expected throttling delay >= 120ms, got ${elapsed}ms`);
  assert.equal(adapter.rateLimitMs, 10000);
});

test('Admin authentication protects /api/scraper endpoints', async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;

  try {
    const checkUnauthorized = (method, route) =>
      new Promise((resolve, reject) => {
        const req = http.request(
          { hostname: '127.0.0.1', port, path: route, method },
          (res) => {
            let body = '';
            res.on('data', (c) => (body += c));
            res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(body) }));
          }
        );
        req.on('error', reject);
        req.end();
      });

    const statusRes = await checkUnauthorized('GET', '/api/scraper/status');
    const logsRes = await checkUnauthorized('GET', '/api/scraper/logs');
    const runRes = await checkUnauthorized('POST', '/api/scraper/run');

    assert.equal(statusRes.status, 401);
    assert.equal(logsRes.status, 401);
    assert.equal(runRes.status, 401);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
