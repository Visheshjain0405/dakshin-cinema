const axios = require('axios');
const cheerio = require('cheerio');
const BaseAdapter = require('../BaseAdapter');

const USER_AGENT =
  'DakshinCinemaBot/1.0 (+https://dakshincinema.wuaze.com; editorial-news-aggregator)';

const MIN_CRAWL_DELAY_MS = 10000; // robots.txt specifies Crawl-delay: 10 for User-agent: *

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function decodeHtmlEntities(str = '') {
  if (!str) return '';
  const $ = cheerio.load(`<span>${str}</span>`);
  return $('span').text().trim();
}

function cleanRssText(rawHtml = '') {
  if (!rawHtml) return '';
  const $ = cheerio.load(rawHtml);
  $('script, style, iframe, ins').remove();

  // Remove standard WordPress RSS footer: "The post ... first appeared on ..."
  $('p').each((_, el) => {
    const text = $(el).text().trim();
    if (/^The post\s+.+?\s+first appeared on\s+/i.test(text) || /^The post\s+.+?\s+appeared first on\s+/i.test(text)) {
      $(el).remove();
    }
  });

  return $.text().replace(/\s+/g, ' ').trim();
}

class Telugu123Adapter extends BaseAdapter {
  constructor(options = {}) {
    super({
      key: '123telugu',
      name: '123Telugu',
      baseUrl: 'https://www.123telugu.com',
      rateLimitMs: Math.max(MIN_CRAWL_DELAY_MS, options.rateLimitMs || MIN_CRAWL_DELAY_MS)
    });
    this.feedUrl = `${this.baseUrl}/feed/`;
    this.newsSitemapUrl = `${this.baseUrl}/sitemap-news.xml`;
    this.robotsUrl = `${this.baseUrl}/robots.txt`;
    this.lastRequestAt = 0;
    this.httpClient = options.httpClient || axios;
  }

  /**
   * Canonicalizes article URLs for reliable duplicate detection.
   * Strips tracking query params, AMP markers, and hash fragments.
   */
  normalizeUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return '';
    try {
      const parsed = new URL(rawUrl.trim());
      parsed.hash = '';

      // Remove tracking & amp query params
      const paramsToRemove = ['amp', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid'];
      paramsToRemove.forEach((p) => parsed.searchParams.delete(p));

      // Strip trailing /amp or /amp/
      parsed.pathname = parsed.pathname.replace(/\/amp\/?$/i, '');

      // Normalize host to lowercase
      parsed.hostname = parsed.hostname.toLowerCase();

      return parsed.toString();
    } catch {
      return '';
    }
  }

  /**
   * Throttled HTTP GET enforcing >= 10s crawl-delay, bounded retries,
   * and immediate stop on 403 / 429 restrictions.
   */
  async throttledGet(url, { retries = 2, accept = '*/*' } = {}) {
    const elapsed = Date.now() - this.lastRequestAt;
    if (this.lastRequestAt > 0 && elapsed < this.rateLimitMs) {
      await sleep(this.rateLimitMs - elapsed);
    }

    let attempt = 0;
    while (attempt <= retries) {
      this.lastRequestAt = Date.now();
      try {
        const res = await this.httpClient.get(url, {
          headers: {
            'User-Agent': USER_AGENT,
            Accept: accept
          },
          timeout: 15000,
          maxRedirects: 3
        });
        return res.data;
      } catch (err) {
        const status = err.response?.status;
        if (status === 403 || status === 429) {
          const stopErr = new Error(
            `Source returned HTTP ${status} for ${url}. Stopping scraper to respect site restrictions.`
          );
          stopErr.code = 'ACCESS_RESTRICTED';
          stopErr.httpStatus = status;
          throw stopErr;
        }

        if (attempt >= retries) {
          throw err;
        }

        const backoffMs = 2000 * Math.pow(2, attempt);
        await sleep(backoffMs);
        attempt += 1;
      }
    }
  }

  /**
   * Parses robots.txt rules for User-agent: *
   */
  parseRobotsTxt(robotsContent = '') {
    const lines = robotsContent.split(/\r?\n/);
    let inWildcardSection = false;
    let crawlDelaySec = 10;
    const allowedPaths = [];
    const disallowedPaths = [];

    for (const rawLine of lines) {
      const line = rawLine.split('#')[0].trim();
      if (!line) continue;

      const [directiveRaw, ...valueParts] = line.split(':');
      if (!directiveRaw || valueParts.length === 0) continue;

      const directive = directiveRaw.trim().toLowerCase();
      const value = valueParts.join(':').trim();

      if (directive === 'user-agent') {
        inWildcardSection = value === '*';
        continue;
      }

      if (!inWildcardSection) continue;

      if (directive === 'crawl-delay') {
        const parsed = parseFloat(value);
        if (!Number.isNaN(parsed) && parsed > 0) {
          crawlDelaySec = parsed;
        }
      } else if (directive === 'allow') {
        allowedPaths.push(value);
      } else if (directive === 'disallow') {
        disallowedPaths.push(value);
      }
    }

    return {
      crawlDelaySec,
      allowedPaths,
      disallowedPaths,
      feedAllowed: !disallowedPaths.includes('/feed/') && !disallowedPaths.includes('/')
    };
  }

  async checkSourceRules() {
    const robotsText = await this.throttledGet(this.robotsUrl, {
      retries: 1,
      accept: 'text/plain'
    });
    const rules = this.parseRobotsTxt(robotsText);

    // Respect published crawl-delay (at least 10 seconds)
    this.rateLimitMs = Math.max(MIN_CRAWL_DELAY_MS, rules.crawlDelaySec * 1000);

    if (!rules.feedAllowed) {
      const err = new Error('123Telugu robots.txt disallows /feed/ for general crawlers.');
      err.code = 'ROBOTS_DISALLOWED';
      throw err;
    }

    return rules;
  }

  /**
   * Parses RSS XML from /feed/ and extracts permitted metadata & summaries.
   */
  parseFeedXml(xmlData = '', maxItems = 15) {
    const $ = cheerio.load(xmlData, { xmlMode: true });
    const items = [];

    $('item').each((_, el) => {
      if (items.length >= maxItems) return false;

      const title = decodeHtmlEntities($(el).find('title').first().text().trim());
      const rawLink = $(el).find('link').first().text().trim();
      const originalUrl = this.normalizeUrl(rawLink);
      const author = decodeHtmlEntities($(el).find('dc\\:creator').first().text().trim());
      const pubDateRaw = $(el).find('pubDate').first().text().trim();
      const descHtml = $(el).find('description').first().text().trim();
      const encodedHtml = $(el).find('content\\:encoded').first().text().trim();

      const categories = [];
      $(el)
        .find('category')
        .each((__, catEl) => {
          const catText = decodeHtmlEntities($(catEl).text().trim());
          if (catText) categories.push(catText);
        });

      // Skip non-article gallery slideshows and non-English /telugu/ duplicate feeds
      if (!title || !originalUrl) return;
      if (originalUrl.includes('gallery.123telugu.com')) return;
      if (originalUrl.includes('/telugu/')) return;

      // Extract featured image from content:encoded or description
      let featuredImageUrl = '';
      if (encodedHtml) {
        const $enc = cheerio.load(encodedHtml);
        featuredImageUrl = $enc('img').first().attr('src') || '';
      }
      if (!featuredImageUrl && descHtml) {
        const $desc = cheerio.load(descHtml);
        featuredImageUrl = $desc('img').first().attr('src') || '';
      }

      const shortDescription = cleanRssText(descHtml).slice(0, 580);
      const contentText = cleanRssText(encodedHtml) || shortDescription;

      let publishedAt = null;
      if (pubDateRaw) {
        const d = new Date(pubDateRaw);
        if (!Number.isNaN(d.getTime())) {
          publishedAt = d;
        }
      }

      items.push({
        sourceName: this.name,
        sourceUrl: this.baseUrl,
        originalUrl,
        title,
        shortDescription,
        content: contentText,
        featuredImage: {
          url: featuredImageUrl,
          alt: title,
          caption: ''
        },
        author,
        categoryName: categories[0] || 'Tollywood',
        publishedAt
      });
    });

    return items;
  }

  /**
   * Parses Google News sitemap XML (/sitemap-news.xml) for article URL discovery.
   */
  parseNewsSitemapXml(xmlData = '', maxItems = 15) {
    const $ = cheerio.load(xmlData, { xmlMode: true });
    const entries = [];

    $('url').each((_, el) => {
      if (entries.length >= maxItems) return false;

      const rawLoc = $(el).find('loc').first().text().trim();
      const originalUrl = this.normalizeUrl(rawLoc);
      if (!originalUrl || originalUrl.includes('gallery.123telugu.com')) return;

      const title = decodeHtmlEntities($(el).find('news\\:title').first().text().trim());
      const pubDateStr = $(el).find('news\\:publication_date').first().text().trim();
      const publishedAt = pubDateStr && !Number.isNaN(new Date(pubDateStr).getTime())
        ? new Date(pubDateStr)
        : null;

      entries.push({
        originalUrl,
        title,
        publishedAt
      });
    });

    return entries;
  }

  /**
   * Extracts structured metadata (JSON-LD & Open Graph) from a permitted AMP article page.
   */
  extractMetadataFromAmpHtml(html = '', fallbackUrl = '') {
    const $ = cheerio.load(html);

    let jsonLd = null;
    $('script[type="application/ld+json"]').each((_, el) => {
      try {
        const parsed = JSON.parse($(el).html() || '{}');
        if (parsed && (parsed.headline || parsed.datePublished || parsed['@type'] === 'NewsArticle')) {
          jsonLd = parsed;
        }
      } catch {
        // Ignore malformed JSON-LD blocks
      }
    });

    const canonicalRaw = $('link[rel="canonical"]').attr('href') || fallbackUrl;
    const originalUrl = this.normalizeUrl(canonicalRaw) || this.normalizeUrl(fallbackUrl);

    const ogTitle = $('meta[property="og:title"]').attr('content') || $('title').text();
    const ogDesc = $('meta[property="og:description"]').attr('content') || '';
    const ogImage = $('meta[property="og:image"]').attr('content') || '';
    const ogPubTime = $('meta[property="article:published_time"]').attr('content') || '';

    const title = decodeHtmlEntities(jsonLd?.headline || ogTitle || '').trim();
    const shortDescription = decodeHtmlEntities(ogDesc).trim().slice(0, 580);
    const imageUrl = jsonLd?.image?.url || (typeof jsonLd?.image === 'string' ? jsonLd.image : '') || ogImage;
    const author = decodeHtmlEntities(jsonLd?.author?.name || '').trim();

    const dateStr = jsonLd?.datePublished || ogPubTime;
    const publishedAt =
      dateStr && !Number.isNaN(new Date(dateStr).getTime()) ? new Date(dateStr) : null;

    return {
      sourceName: this.name,
      sourceUrl: this.baseUrl,
      originalUrl,
      title,
      shortDescription,
      content: shortDescription,
      featuredImage: {
        url: imageUrl,
        alt: title,
        caption: ''
      },
      author,
      publishedAt
    };
  }

  /**
   * Main V1 discovery & extraction pipeline for 123Telugu.
   * Uses permitted RSS feed (/feed/) as primary source.
   */
  async discoverAndExtract({ maxArticles = 15 } = {}) {
    await this.checkSourceRules();

    const feedXml = await this.throttledGet(this.feedUrl, {
      retries: 2,
      accept: 'application/rss+xml, application/xml, text/xml'
    });

    return this.parseFeedXml(feedXml, maxArticles);
  }
}

module.exports = Telugu123Adapter;
