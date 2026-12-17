const cheerio = require('cheerio');
const { env } = require('../config/env');

const INSTAGRAM_URL = 'https://instagram.com/dakshincinema6';

function getSiteBaseUrl() {
  return (env.frontendUrl || 'https://www.dakshincinema.com').replace(/\/+$/, '');
}

/**
 * Resolves a canonical URL automatically from the article slug when none is provided.
 */
function resolveAutoCanonicalUrl(canonicalUrl, slug) {
  const trimmed = typeof canonicalUrl === 'string' ? canonicalUrl.trim() : '';
  if (trimmed) {
    return trimmed;
  }
  const normalizedSlug = typeof slug === 'string' ? slug.trim().replace(/^\/+|\/+$/g, '') : '';
  if (!normalizedSlug) {
    return '';
  }
  return `${getSiteBaseUrl()}/news/${normalizedSlug}`;
}

/**
 * Idempotently appends internal Dakshin Cinema links (from related movies,
 * celebrities, articles, or category) and a "Follow us on Instagram" CTA
 * if not already present in the article HTML.
 */
function enrichArticleHtmlWithLinks(
  html = '',
  {
    category = null,
    relatedMovies = [],
    relatedCelebrities = [],
    relatedArticles = []
  } = {}
) {
  if (!html || typeof html !== 'string' || !html.trim()) {
    return html || '';
  }

  const $ = cheerio.load(html);
  const baseUrl = getSiteBaseUrl();

  let hasInternalLink = false;
  let hasInstagramLink = false;

  $('a[href]').each((_, el) => {
    const href = ($(el).attr('href') || '').trim().toLowerCase();
    if (!href) return;
    if (
      href.startsWith('/news/') ||
      href.startsWith('/movie/') ||
      href.startsWith('/celebrity/') ||
      href.startsWith('/category/') ||
      href.includes('dakshincinema.com')
    ) {
      hasInternalLink = true;
    }
    if (href.includes('instagram.com/dakshincinema6')) {
      hasInstagramLink = true;
    }
  });

  const blocksToAppend = [];

  if (!hasInternalLink) {
    const internalLinks = [];
    for (const movie of relatedMovies) {
      if (movie && movie.slug && movie.title) {
        internalLinks.push({
          href: `${baseUrl}/movie/${movie.slug}`,
          label: movie.title
        });
      }
      if (internalLinks.length >= 2) break;
    }
    for (const celeb of relatedCelebrities) {
      if (internalLinks.length >= 3) break;
      if (celeb && celeb.slug && (celeb.displayName || celeb.fullName)) {
        internalLinks.push({
          href: `${baseUrl}/celebrity/${celeb.slug}`,
          label: celeb.displayName || celeb.fullName
        });
      }
    }
    for (const art of relatedArticles) {
      if (internalLinks.length >= 3) break;
      if (art && art.slug && art.title) {
        internalLinks.push({
          href: `${baseUrl}/news/${art.slug}`,
          label: art.title
        });
      }
    }
    if (internalLinks.length === 0 && category && category.slug && category.name) {
      internalLinks.push({
        href: `${baseUrl}/category/${category.slug}`,
        label: `More ${category.name} News`
      });
    }

    if (internalLinks.length > 0) {
      const linksHtml = internalLinks
        .map((item) => `<a href="${item.href}">${cheerio.load('')('<span>').text(item.label).html()}</a>`)
        .join(' | ');
      blocksToAppend.push(`<p><strong>Read also:</strong> ${linksHtml}</p>`);
    }
  }

  if (!hasInstagramLink) {
    blocksToAppend.push(
      `<p>Follow us on <a href="${INSTAGRAM_URL}" target="_blank" rel="noopener noreferrer">Instagram (@dakshincinema6)</a> for the latest South Indian cinema news and updates.</p>`
    );
  }

  if (blocksToAppend.length === 0) {
    return html;
  }

  const container = $('article').length > 0 ? $('article').first() : $('body');
  container.append(`\n${blocksToAppend.join('\n')}\n`);

  return $('article').length > 0 ? $.html('article') : container.html() || html;
}

module.exports = {
  INSTAGRAM_URL,
  resolveAutoCanonicalUrl,
  enrichArticleHtmlWithLinks
};
