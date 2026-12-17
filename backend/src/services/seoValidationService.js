const cheerio = require('cheerio');
const { countWordsInHtml, getFirstParagraphText } = require('../utils/htmlSanitizer');

function normalizeText(str = '') {
  return String(str).toLowerCase().replace(/\s+/g, ' ').trim();
}

function countOccurrences(haystack = '', needle = '') {
  const h = normalizeText(haystack);
  const n = normalizeText(needle);
  if (!h || !n) return 0;
  let count = 0;
  let pos = 0;
  while ((pos = h.indexOf(n, pos)) !== -1) {
    count += 1;
    pos += n.length;
  }
  return count;
}

/**
 * Evaluates Basic SEO, Additional SEO, Title Readability, and Content Readability
 * for a Dakshin Cinema news article.
 */
function validateArticleSeo(article = {}) {
  const title = (article.title || '').trim();
  const slug = (article.slug || '').trim().toLowerCase();
  const focusKeyword = (article.focusKeyword || article.seo?.focusKeyword || '').trim();
  const seoTitle = (article.seoTitle || article.seo?.metaTitle || '').trim();
  const metaDescription = (
    article.metaDescription ||
    article.seo?.metaDescription ||
    ''
  ).trim();
  const imageAlt = (article.imageAlt || article.featuredImage?.alt || '').trim();
  const contentHtml = article.content || article.contentHtml || '';

  const $ = cheerio.load(contentHtml || '');
  const headings = [];
  $('h2, h3').each((_, el) => {
    const t = $(el).text().replace(/\s+/g, ' ').trim();
    if (t) headings.push({ tag: el.tagName.toLowerCase(), text: t });
  });

  const linksCount = $('a[href]').not('nav[data-toc="true"] a').length;
  const hasToc = $('nav[data-toc="true"]').length > 0 || $('a[href^="#"]').length >= 2;

  // Exclude TOC nav from editorial body text & paragraph checks
  $('nav[data-toc="true"]').remove();
  const plainBody = $.text().replace(/\s+/g, ' ').trim();
  const wordCount = countWordsInHtml(contentHtml);
  const firstParagraph = getFirstParagraphText(contentHtml);

  const longParagraphs = [];
  $('p').each((_, el) => {
    const pText = $(el).text().replace(/\s+/g, ' ').trim();
    const pWords = pText ? pText.split(/\s+/).length : 0;
    if (pWords > 120) longParagraphs.push(pWords);
  });

  const kwLower = normalizeText(focusKeyword);
  const kwSlug = kwLower.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const bodyKwOccurrences = kwLower ? countOccurrences(plainBody, kwLower) : 0;
  const kwWordLen = kwLower ? kwLower.split(/\s+/).length : 0;
  const keywordDensity =
    wordCount > 0 && bodyKwOccurrences > 0
      ? Number((((bodyKwOccurrences * kwWordLen) / wordCount) * 100).toFixed(2))
      : 0;

  const checks = [];

  // --- BASIC SEO ---
  checks.push({
    id: 'focus-keyword-exists',
    category: 'Basic SEO',
    label: 'Focus Keyword Set',
    status: focusKeyword ? 'pass' : 'error',
    message: focusKeyword
      ? `Primary focus keyword: "${focusKeyword}"`
      : 'Set a primary focus keyword for this article.'
  });

  checks.push({
    id: 'keyword-in-seo-title',
    category: 'Basic SEO',
    label: 'Focus Keyword in SEO Title',
    status:
      !focusKeyword
        ? 'warning'
        : normalizeText(seoTitle).includes(kwLower)
        ? 'pass'
        : 'error',
    message: !focusKeyword
      ? 'Add a focus keyword first.'
      : normalizeText(seoTitle).includes(kwLower)
      ? 'Focus keyword appears in the SEO title.'
      : 'Include the focus keyword in the SEO title.'
  });

  checks.push({
    id: 'keyword-in-meta-desc',
    category: 'Basic SEO',
    label: 'Focus Keyword in Meta Description',
    status:
      !focusKeyword
        ? 'warning'
        : normalizeText(metaDescription).includes(kwLower)
        ? 'pass'
        : 'error',
    message: !focusKeyword
      ? 'Add a focus keyword first.'
      : normalizeText(metaDescription).includes(kwLower)
      ? 'Focus keyword appears in the meta description.'
      : 'Include the focus keyword naturally in the meta description.'
  });

  checks.push({
    id: 'keyword-in-slug',
    category: 'Basic SEO',
    label: 'Focus Keyword in URL Slug',
    status:
      !focusKeyword || !slug
        ? 'warning'
        : slug.includes(kwSlug)
        ? 'pass'
        : 'warning',
    message:
      slug && kwSlug && slug.includes(kwSlug)
        ? 'Focus keyword appears in the URL slug.'
        : 'Consider including the focus keyword in the URL slug.'
  });

  checks.push({
    id: 'keyword-in-first-paragraph',
    category: 'Basic SEO',
    label: 'Focus Keyword in Introduction',
    status:
      !focusKeyword
        ? 'warning'
        : normalizeText(firstParagraph).includes(kwLower)
        ? 'pass'
        : 'warning',
    message:
      focusKeyword && normalizeText(firstParagraph).includes(kwLower)
        ? 'Focus keyword appears in the opening paragraph.'
        : 'Include the focus keyword naturally in the first paragraph.'
  });

  checks.push({
    id: 'word-count-target',
    category: 'Basic SEO',
    label: 'Article Word Count (400–600 target)',
    status:
      wordCount >= 400 && wordCount <= 650
        ? 'pass'
        : wordCount >= 250
        ? 'warning'
        : 'error',
    message:
      wordCount >= 400 && wordCount <= 650
        ? `Great editorial length: ${wordCount} words.`
        : wordCount < 400
        ? `Currently ${wordCount} words (target 400–600 when source facts allow; avoid padding).`
        : `${wordCount} words (slightly above 600-word target; consider tightening).`
  });

  // --- ADDITIONAL SEO ---
  const kwInHeading =
    Boolean(kwLower) &&
    headings.some((h) => normalizeText(h.text).includes(kwLower));

  checks.push({
    id: 'keyword-in-heading',
    category: 'Additional SEO',
    label: 'Focus Keyword in Subheading (H2/H3)',
    status: !focusKeyword ? 'warning' : kwInHeading ? 'pass' : 'warning',
    message: kwInHeading
      ? 'Focus keyword appears in at least one H2/H3 heading.'
      : 'Include the focus keyword in at least one H2 or H3 subheading.'
  });

  checks.push({
    id: 'keyword-density',
    category: 'Additional SEO',
    label: 'Keyword Density & Natural Usage',
    status:
      !focusKeyword
        ? 'warning'
        : bodyKwOccurrences === 0
        ? 'error'
        : keywordDensity > 2.5
        ? 'warning'
        : 'pass',
    message:
      bodyKwOccurrences === 0
        ? 'Focus keyword does not appear in the article body.'
        : keywordDensity > 2.5
        ? `Keyword density is ${keywordDensity}% (${bodyKwOccurrences} uses) — avoid over-optimization.`
        : `Natural usage: ${bodyKwOccurrences} occurrence(s) (~${keywordDensity}% density).`
  });

  checks.push({
    id: 'image-alt-text',
    category: 'Additional SEO',
    label: 'Featured Image Alt Text',
    status: imageAlt ? 'pass' : 'warning',
    message: imageAlt
      ? 'Featured image alt text is set.'
      : 'Add descriptive alt text for the featured image.'
  });

  checks.push({
    id: 'slug-length',
    category: 'Additional SEO',
    label: 'URL Slug Length (<= 75 chars)',
    status: slug && slug.length <= 75 ? 'pass' : 'warning',
    message: slug
      ? `Slug is ${slug.length} characters.`
      : 'URL slug is missing.'
  });

  checks.push({
    id: 'meta-description-length',
    category: 'Additional SEO',
    label: 'Meta Description Length (140–160 chars)',
    status:
      metaDescription.length >= 120 && metaDescription.length <= 165
        ? 'pass'
        : metaDescription.length > 0
        ? 'warning'
        : 'error',
    message:
      metaDescription.length > 0
        ? `Meta description is ${metaDescription.length} characters (target 140–160).`
        : 'Meta description is missing.'
  });

  checks.push({
    id: 'links-check',
    category: 'Additional SEO',
    label: 'Internal / External Links',
    status: linksCount > 0 ? 'pass' : 'warning',
    message:
      linksCount > 0
        ? `${linksCount} link(s) included in article.`
        : 'Consider adding a relevant internal Dakshin Cinema link or authoritative source link.'
  });

  // --- TITLE READABILITY ---
  checks.push({
    id: 'seo-title-length',
    category: 'Title Readability',
    label: 'SEO Title Length (45–65 chars)',
    status:
      seoTitle.length >= 45 && seoTitle.length <= 65
        ? 'pass'
        : seoTitle.length > 0
        ? 'warning'
        : 'error',
    message:
      seoTitle.length > 0
        ? `SEO title is ${seoTitle.length} characters (target 50–60).`
        : 'SEO title is missing.'
  });

  const kwNearStart =
    Boolean(kwLower) &&
    normalizeText(seoTitle).indexOf(kwLower) >= 0 &&
    normalizeText(seoTitle).indexOf(kwLower) <= 20;

  checks.push({
    id: 'keyword-near-title-start',
    category: 'Title Readability',
    label: 'Focus Keyword Near Start of Title',
    status: !focusKeyword ? 'warning' : kwNearStart ? 'pass' : 'warning',
    message: kwNearStart
      ? 'Focus keyword appears near the beginning of the SEO title.'
      : 'Try placing the focus keyword closer to the start of the SEO title.'
  });

  // --- CONTENT READABILITY ---
  checks.push({
    id: 'headings-structure',
    category: 'Content Readability',
    label: 'H2 / H3 Heading Structure',
    status: headings.length >= 2 ? 'pass' : 'warning',
    message:
      headings.length >= 2
        ? `${headings.length} subheading(s) found for clear structure.`
        : 'Add at least 2 H2/H3 subheadings to break up the article.'
  });

  checks.push({
    id: 'short-paragraphs',
    category: 'Content Readability',
    label: 'Short Readable Paragraphs',
    status: longParagraphs.length === 0 ? 'pass' : 'warning',
    message:
      longParagraphs.length === 0
        ? 'All paragraphs are concise and readable.'
        : `${longParagraphs.length} paragraph(s) exceed 120 words — consider splitting.`
  });

  checks.push({
    id: 'table-of-contents',
    category: 'Content Readability',
    label: 'Table of Contents (Long Articles)',
    status: wordCount < 320 || hasToc ? 'pass' : 'warning',
    message:
      wordCount < 320
        ? 'Not required for short updates.'
        : hasToc
        ? 'Table of Contents with anchor links is present.'
        : 'Add a Table of Contents linking to H2 sections.'
  });

  const passCount = checks.filter((c) => c.status === 'pass').length;
  const warningCount = checks.filter((c) => c.status === 'warning').length;
  const errorCount = checks.filter((c) => c.status === 'error').length;
  const totalChecks = checks.length;
  const scorePercentage =
    totalChecks > 0
      ? Math.round(((passCount + warningCount * 0.5) / totalChecks) * 100)
      : 0;

  const summary = {
    passCount,
    warningCount,
    errorCount,
    totalChecks,
    scorePercentage
  };

  return {
    wordCount,
    keywordDensity,
    bodyKwOccurrences,
    headingsCount: headings.length,
    summary,
    checks
  };
}

module.exports = {
  validateArticleSeo
};
