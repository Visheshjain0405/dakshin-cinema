const test = require('node:test');
const assert = require('node:assert/strict');
const axios = require('axios');

const { env } = require('../src/config/env');
const {
  triggerFrontendRevalidation,
  buildNewsRevalidationPayload
} = require('../src/services/seoSyncService');

test('triggerFrontendRevalidation skips cleanly when FRONTEND_URL or REVALIDATION_SECRET is missing', async () => {
  const prevUrl = env.frontendUrl;
  const prevSecret = env.revalidationSecret;
  env.frontendUrl = '';
  env.revalidationSecret = '';

  try {
    const result = await triggerFrontendRevalidation({ type: 'news', slug: 'test-slug' });
    assert.equal(result.skipped, true);
  } finally {
    env.frontendUrl = prevUrl;
    env.revalidationSecret = prevSecret;
  }
});

test('triggerFrontendRevalidation posts payload with secret header and never throws on error', async () => {
  const prevUrl = env.frontendUrl;
  const prevSecret = env.revalidationSecret;
  const originalPost = axios.post;

  env.frontendUrl = 'https://dakshincinema.com';
  env.revalidationSecret = 'test-revalidate-secret';

  let captured = null;
  axios.post = async (url, payload, config) => {
    captured = { url, payload, config };
    return { status: 200, data: { revalidated: true } };
  };

  try {
    const okResult = await triggerFrontendRevalidation({ type: 'movie', slug: 'kalki-2898-ad' });
    assert.equal(okResult.ok, true);
    assert.equal(captured.url, 'https://dakshincinema.com/api/revalidate');
    assert.equal(captured.config.headers['x-revalidate-secret'], 'test-revalidate-secret');
    assert.deepEqual(captured.payload, { type: 'movie', slug: 'kalki-2898-ad' });

    axios.post = async () => {
      throw new Error('Network error');
    };
    const errResult = await triggerFrontendRevalidation({ type: 'news', slug: 'failing-slug' });
    assert.equal(errResult.ok, false);
    assert.equal(errResult.error, 'Network error');
  } finally {
    axios.post = originalPost;
    env.frontendUrl = prevUrl;
    env.revalidationSecret = prevSecret;
  }
});

test('buildNewsRevalidationPayload extracts oldSlug, oldCategorySlug, and related cinema slugs', () => {
  const payload = buildNewsRevalidationPayload({
    slug: 'new-article',
    oldSlug: 'old-article',
    categorySlug: 'telugu',
    oldCategorySlug: 'tollywood',
    relatedMovies: [{ slug: 'kalki-2898-ad' }],
    relatedCelebrities: [{ slug: 'prabhas' }]
  });

  assert.deepEqual(payload, {
    type: 'news',
    slug: 'new-article',
    oldSlug: 'old-article',
    categorySlug: 'telugu',
    oldCategorySlug: 'tollywood',
    relatedMovieSlugs: ['kalki-2898-ad'],
    relatedCelebritySlugs: ['prabhas']
  });
});
