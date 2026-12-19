const cheerio = require('cheerio');
const mongoose = require('mongoose');
const { env } = require('../config/env');
const News = require('../models/News');
const Category = require('../models/Category');
const Movie = require('../models/Movie');
const Celebrity = require('../models/Celebrity');

const INSTAGRAM_URL = 'https://instagram.com/dakshincinema6';

function getSiteBaseUrl() {
  return (env.frontendUrl || 'https://www.dakshincinema.com').replace(/\/+$/, '');
}

function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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
 * Finds relevant published movies, celebrities, news articles, and category
 * from explicit selections AND article tags/keywords.
 */
async function findMatchingInternalRefs({
  categoryId = null,
  tags = [],
  focusKeyword = '',
  secondaryKeywords = [],
  relatedMovies = [],
  relatedCelebrities = [],
  excludeNewsId = null
} = {}) {
  const validMovieIds = (relatedMovies || [])
    .map(String)
    .filter((id) => mongoose.Types.ObjectId.isValid(id));
  const validCelebIds = (relatedCelebrities || [])
    .map(String)
    .filter((id) => mongoose.Types.ObjectId.isValid(id));

  const searchTerms = [
    ...(Array.isArray(tags) ? tags : []),
    focusKeyword,
    ...(Array.isArray(secondaryKeywords) ? secondaryKeywords : [])
  ]
    .map((t) => String(t || '').trim())
    .filter((t) => t.length >= 3);

  const uniqueTerms = [...new Set(searchTerms)].slice(0, 8);
  const termRegexes = uniqueTerms.map((t) => new RegExp(`^${escapeRegex(t)}$`, 'i'));

  const newsExclude =
    excludeNewsId && mongoose.Types.ObjectId.isValid(String(excludeNewsId))
      ? { _id: { $ne: excludeNewsId } }
      : {};

  const [
    catDoc,
    explicitMovies,
    explicitCelebs,
    tagMatchedMovies,
    tagMatchedCelebs,
    tagMatchedNews,
    fallbackCategoryNews
  ] = await Promise.all([
    categoryId && mongoose.Types.ObjectId.isValid(String(categoryId))
      ? Category.findById(categoryId).select('name slug').lean()
      : Promise.resolve(null),
    validMovieIds.length
      ? Movie.find({ _id: { $in: validMovieIds }, publishStatus: 'published' })
          .select('title slug')
          .lean()
      : Promise.resolve([]),
    validCelebIds.length
      ? Celebrity.find({ _id: { $in: validCelebIds }, publishStatus: 'published' })
          .select('displayName fullName slug')
          .lean()
      : Promise.resolve([]),
    termRegexes.length
      ? Movie.find({
          publishStatus: 'published',
          title: { $in: termRegexes }
        })
          .select('title slug')
          .limit(3)
          .lean()
      : Promise.resolve([]),
    termRegexes.length
      ? Celebrity.find({
          publishStatus: 'published',
          $or: [
            { displayName: { $in: termRegexes } },
            { fullName: { $in: termRegexes } }
          ]
        })
          .select('displayName fullName slug')
          .limit(3)
          .lean()
      : Promise.resolve([]),
    termRegexes.length
      ? News.find({
          ...newsExclude,
          status: 'published',
          isTrashed: { $ne: true },
          tags: { $in: termRegexes }
        })
          .select('title slug')
          .sort({ publishedAt: -1 })
          .limit(3)
          .lean()
      : Promise.resolve([]),
    categoryId && mongoose.Types.ObjectId.isValid(String(categoryId))
      ? News.find({
          ...newsExclude,
          category: categoryId,
          status: 'published',
          isTrashed: { $ne: true }
        })
          .select('title slug')
          .sort({ publishedAt: -1 })
          .limit(2)
          .lean()
      : Promise.resolve([])
  ]);

  const seenMovieSlugs = new Set();
  const mergedMovies = [];
  for (const m of [...explicitMovies, ...tagMatchedMovies]) {
    if (m && m.slug && !seenMovieSlugs.has(m.slug)) {
      seenMovieSlugs.add(m.slug);
      mergedMovies.push(m);
    }
  }

  const seenCelebSlugs = new Set();
  const mergedCelebs = [];
  for (const c of [...explicitCelebs, ...tagMatchedCelebs]) {
    if (c && c.slug && !seenCelebSlugs.has(c.slug)) {
      seenCelebSlugs.add(c.slug);
      mergedCelebs.push(c);
    }
  }

  const seenNewsSlugs = new Set();
  const mergedNews = [];
  for (const n of [...tagMatchedNews, ...fallbackCategoryNews]) {
    if (n && n.slug && !seenNewsSlugs.has(n.slug)) {
      seenNewsSlugs.add(n.slug);
      mergedNews.push(n);
    }
  }

  return {
    category: catDoc,
    relatedMovies: mergedMovies,
    relatedCelebrities: mergedCelebs,
    relatedArticles: mergedNews
  };
}

/**
 * Idempotently appends internal Dakshin Cinema "Read more:" links (from related
 * movies, celebrities, tag-matched articles, or category) and a
 * "Follow us on Instagram" CTA if not already present in the article HTML.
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
    const seenHrefs = new Set();
    const pushLink = (href, label) => {
      if (!href || !label || seenHrefs.has(href) || internalLinks.length >= 3) return;
      seenHrefs.add(href);
      internalLinks.push({ href, label });
    };

    for (const movie of relatedMovies) {
      if (movie && movie.slug && movie.title) {
        pushLink(`${baseUrl}/movie/${movie.slug}`, movie.title);
      }
    }
    for (const celeb of relatedCelebrities) {
      if (celeb && celeb.slug && (celeb.displayName || celeb.fullName)) {
        pushLink(`${baseUrl}/celebrity/${celeb.slug}`, celeb.displayName || celeb.fullName);
      }
    }
    for (const art of relatedArticles) {
      if (art && art.slug && art.title) {
        pushLink(`${baseUrl}/news/${art.slug}`, art.title);
      }
    }
    if (internalLinks.length === 0 && category && category.slug && category.name) {
      pushLink(`${baseUrl}/category/${category.slug}`, `More ${category.name} News`);
    }

    if (internalLinks.length > 0) {
      const linksHtml = internalLinks
        .map((item) => `<a href="${item.href}">${cheerio.load('')('<span>').text(item.label).html()}</a>`)
        .join(' | ');
      blocksToAppend.push(`<p><strong>Read more:</strong> ${linksHtml}</p>`);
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
  findMatchingInternalRefs,
  enrichArticleHtmlWithLinks
};
