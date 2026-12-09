const cheerio = require('cheerio');
const slugify = require('./slugify');

const ALLOWED_TAGS = new Set([
  'article',
  'nav',
  'section',
  'h2',
  'h3',
  'h4',
  'p',
  'strong',
  'b',
  'em',
  'i',
  'ul',
  'ol',
  'li',
  'blockquote',
  'a',
  'br',
  'figure',
  'figcaption'
]);

/**
 * Counts actual editorial words in HTML (excluding HTML tags).
 */
function countWordsInHtml(html = '') {
  if (!html || typeof html !== 'string') return 0;
  const $ = cheerio.load(html);
  // Exclude Table of Contents nav from editorial word count
  $('nav[data-toc="true"]').remove();
  const text = $.text().replace(/\s+/g, ' ').trim();
  if (!text) return 0;
  return text.split(/\s+/).filter(Boolean).length;
}

/**
 * Extracts plain text of the first paragraph from HTML.
 */
function getFirstParagraphText(html = '') {
  if (!html || typeof html !== 'string') return '';
  const $ = cheerio.load(html);
  const firstP = $('p').first().text().replace(/\s+/g, ' ').trim();
  return firstP || '';
}

/**
 * Sanitizes HTML: removes scripts, iframes, styles, event handlers, and inline CSS.
 */
function sanitizeArticleHtml(rawHtml = '') {
  if (!rawHtml || typeof rawHtml !== 'string') return '';

  const $ = cheerio.load(rawHtml, null, false);

  // Remove dangerous elements completely
  $('script, style, iframe, object, embed, form, input, button, svg').remove();

  $('*').each((_, el) => {
    const tagName = (el.tagName || '').toLowerCase();
    if (!tagName) return;

    if (!ALLOWED_TAGS.has(tagName)) {
      // Unwrap disallowed tags while preserving inner text/children
      $(el).replaceWith($(el).contents());
      return;
    }

    const attribs = el.attribs || {};
    for (const attr of Object.keys(attribs)) {
      const lowerAttr = attr.toLowerCase();
      if (lowerAttr.startsWith('on') || lowerAttr === 'style' || lowerAttr === 'class') {
        $(el).removeAttr(attr);
        continue;
      }

      if (tagName === 'a') {
        if (!['href', 'target', 'rel'].includes(lowerAttr)) {
          $(el).removeAttr(attr);
        } else if (lowerAttr === 'href') {
          const hrefVal = (attribs[attr] || '').trim();
          if (/^javascript:/i.test(hrefVal) || /^data:/i.test(hrefVal)) {
            $(el).removeAttr('href');
          }
        }
      } else if (tagName === 'h2' || tagName === 'h3') {
        if (lowerAttr !== 'id') $(el).removeAttr(attr);
      } else if (tagName === 'nav') {
        if (!['aria-label', 'data-toc'].includes(lowerAttr)) $(el).removeAttr(attr);
      } else {
        $(el).removeAttr(attr);
      }
    }
  });

  return $.html().trim();
}

/**
 * Adds anchor IDs to H2 headings and prepends a Table of Contents for longer articles (>= 2 H2s).
 */
function addHeadingAnchorsAndToc(sanitizedHtml = '') {
  if (!sanitizedHtml) return '';
  const $ = cheerio.load(sanitizedHtml, null, false);

  // Remove any stale TOC before regenerating
  $('nav[data-toc="true"]').remove();

  const h2Items = [];
  $('h2').each((idx, el) => {
    const headingText = $(el).text().replace(/\s+/g, ' ').trim();
    if (!headingText) return;
    const anchorId = slugify(headingText) || `section-${idx + 1}`;
    $(el).attr('id', anchorId);
    h2Items.push({ id: anchorId, text: headingText });
  });

  const wordCount = countWordsInHtml($.html());
  if (h2Items.length >= 2 && wordCount >= 320) {
    const tocLinks = h2Items
      .map((h) => `<li><a href="#${h.id}">${h.text}</a></li>`)
      .join('');
    const tocHtml = `<nav data-toc="true" aria-label="Table of Contents"><p><strong>In This Article</strong></p><ul>${tocLinks}</ul></nav>`;

    const firstP = $('p').first();
    if (firstP.length > 0) {
      firstP.after(tocHtml);
    } else {
      $.root().prepend(tocHtml);
    }
  }

  return $.html().trim();
}

module.exports = {
  countWordsInHtml,
  getFirstParagraphText,
  sanitizeArticleHtml,
  addHeadingAnchorsAndToc
};
