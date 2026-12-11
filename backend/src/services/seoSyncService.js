const axios = require('axios');
const { env } = require('../config/env');

/**
 * Notify the Next.js public frontend to purge its cache and regenerate
 * sitemaps, RSS feed, and affected detail/listing pages on demand.
 * Never throws so editorial operations cannot fail due to webhook issues.
 */
async function triggerFrontendRevalidation(payload) {
  if (!env.frontendUrl || !env.revalidationSecret) {
    return { skipped: true, reason: 'FRONTEND_URL or REVALIDATION_SECRET not configured' };
  }

  const endpoint = `${env.frontendUrl}/api/revalidate`;

  try {
    const response = await axios.post(endpoint, payload, {
      timeout: 5000,
      headers: {
        'Content-Type': 'application/json',
        'x-revalidate-secret': env.revalidationSecret
      }
    });
    return { ok: true, status: response.status, data: response.data };
  } catch (err) {
    const status = err?.response?.status;
    console.warn(
      `[SEO Sync] Frontend revalidation failed (${payload?.type || 'unknown'}${status ? `, HTTP ${status}` : ''}):`,
      err.message
    );
    return { ok: false, error: err.message };
  }
}

function buildNewsRevalidationPayload({
  slug,
  oldSlug,
  categorySlug,
  oldCategorySlug,
  relatedMovies = [],
  relatedCelebrities = []
}) {
  return {
    type: 'news',
    slug: slug || undefined,
    oldSlug: oldSlug && oldSlug !== slug ? oldSlug : undefined,
    categorySlug: categorySlug || undefined,
    oldCategorySlug:
      oldCategorySlug && oldCategorySlug !== categorySlug ? oldCategorySlug : undefined,
    relatedMovieSlugs: relatedMovies
      .map((m) => (m && typeof m === 'object' ? m.slug : null))
      .filter(Boolean),
    relatedCelebritySlugs: relatedCelebrities
      .map((c) => (c && typeof c === 'object' ? c.slug : null))
      .filter(Boolean)
  };
}

module.exports = {
  triggerFrontendRevalidation,
  buildNewsRevalidationPayload
};
