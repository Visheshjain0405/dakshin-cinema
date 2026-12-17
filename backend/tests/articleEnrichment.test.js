const test = require('node:test');
const assert = require('node:assert/strict');

const { env } = require('../src/config/env');
const {
  INSTAGRAM_URL,
  resolveAutoCanonicalUrl,
  enrichArticleHtmlWithLinks
} = require('../src/services/articleEnrichmentService');
const { validateArticleSeo } = require('../src/services/seoValidationService');

test('resolveAutoCanonicalUrl auto-builds canonical URL from slug when empty and preserves explicit URL', () => {
  const prevUrl = env.frontendUrl;
  env.frontendUrl = 'https://www.dakshincinema.com';
  try {
    assert.equal(
      resolveAutoCanonicalUrl('', 'kalki-2898-ad-update'),
      'https://www.dakshincinema.com/news/kalki-2898-ad-update'
    );
    assert.equal(
      resolveAutoCanonicalUrl('https://www.dakshincinema.com/news/custom', 'kalki-2898-ad-update'),
      'https://www.dakshincinema.com/news/custom'
    );
  } finally {
    env.frontendUrl = prevUrl;
  }
});

test('enrichArticleHtmlWithLinks adds internal links and Instagram CTA idempotently', () => {
  const prevUrl = env.frontendUrl;
  env.frontendUrl = 'https://www.dakshincinema.com';
  try {
    const baseHtml = '<article><p>Prabhas begins shooting for his next film in Hyderabad.</p></article>';
    const enriched = enrichArticleHtmlWithLinks(baseHtml, {
      category: { name: 'Tollywood', slug: 'tollywood' },
      relatedMovies: [{ title: 'Kalki 2898 AD', slug: 'kalki-2898-ad' }],
      relatedCelebrities: [{ displayName: 'Prabhas', slug: 'prabhas' }],
      relatedArticles: [{ title: 'Salaar Box Office', slug: 'salaar-box-office' }]
    });

    assert.ok(enriched.includes('https://www.dakshincinema.com/movie/kalki-2898-ad'));
    assert.ok(enriched.includes('https://www.dakshincinema.com/celebrity/prabhas'));
    assert.ok(enriched.includes(INSTAGRAM_URL));
    assert.ok(enriched.includes('Follow us on'));

    // Running again must not duplicate either Read also or Instagram CTA
    const enrichedAgain = enrichArticleHtmlWithLinks(enriched, {
      category: { name: 'Tollywood', slug: 'tollywood' },
      relatedMovies: [{ title: 'Kalki 2898 AD', slug: 'kalki-2898-ad' }]
    });
    assert.equal(enrichedAgain.match(/instagram\.com\/dakshincinema6/g)?.length, 1);
    assert.equal(enrichedAgain.match(/Read also:/g)?.length, 1);
  } finally {
    env.frontendUrl = prevUrl;
  }
});

test('validateArticleSeo returns summary.scorePercentage between 0 and 100', () => {
  const report = validateArticleSeo({
    title: 'Prabhas Upcoming Movie Update',
    slug: 'prabhas-upcoming-movie-update',
    focusKeyword: 'Prabhas upcoming movie',
    seoTitle: 'Prabhas Upcoming Movie Update: Shoot Begins in Hyderabad',
    metaDescription: 'Prabhas upcoming movie update reveals shoot schedule and cast details for fans.',
    imageAlt: 'Prabhas upcoming movie still',
    content: '<p>Prabhas upcoming movie news.</p><h2>Details</h2><p>More updates.</p><h2>Cast</h2><p>Full cast.</p>'
  });
  assert.equal(typeof report.summary.scorePercentage, 'number');
  assert.ok(report.summary.scorePercentage >= 0 && report.summary.scorePercentage <= 100);
});
