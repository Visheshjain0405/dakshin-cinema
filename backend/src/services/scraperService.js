const News = require('../models/News');
const ScrapedArticle = require('../models/ScrapedArticle');
const ScrapeLog = require('../models/ScrapeLog');
const Settings = require('../models/Settings');
const Telugu123Adapter = require('../scrapers/adapters/123TeluguAdapter');

// V1 Registry: Single website adapter only. V2 can register additional adapters here.
const ADAPTERS = {
  '123telugu': Telugu123Adapter
};

async function ensureDefaultScraperSettings() {
  let settings = await Settings.findOne({ key: 'global' });
  if (!settings) {
    settings = await Settings.create({
      key: 'global',
      scraper: {
        enabled: true,
        adapterKey: '123telugu',
        targetName: '123Telugu',
        targetUrl: 'https://www.123telugu.com',
        rateLimitMs: 10000,
        maxArticlesPerRun: 15
      }
    });
  } else if (!settings.scraper?.adapterKey) {
    settings.scraper = {
      enabled: true,
      adapterKey: '123telugu',
      targetName: '123Telugu',
      targetUrl: 'https://www.123telugu.com',
      rateLimitMs: 10000,
      maxArticlesPerRun: 15
    };
    await settings.save();
  }
  return settings;
}

async function runSingleSourceScrape(triggeredBy = 'manual', options = {}) {
  const settings = await ensureDefaultScraperSettings();
  const adapterKey = settings.scraper?.adapterKey || '123telugu';
  const AdapterClass = ADAPTERS[adapterKey];

  if (!AdapterClass) {
    throw new Error(`No scraper adapter registered for key "${adapterKey}".`);
  }

  // Prevent overlapping runs
  const runningJob = await ScrapeLog.findOne({ status: 'running' }).lean();
  if (runningJob) {
    const err = new Error('A scraping job is already in progress. Please wait for it to finish.');
    err.statusCode = 409;
    throw err;
  }

  const adapter =
    options.adapter ||
    new AdapterClass({
      rateLimitMs: settings.scraper?.rateLimitMs || 10000
    });

  const log = await ScrapeLog.create({
    sourceName: adapter.name,
    sourceUrl: adapter.baseUrl,
    status: 'running',
    triggeredBy,
    startedAt: new Date()
  });

  const startMs = Date.now();
  let discoveredCount = 0;
  let savedCount = 0;
  let duplicateCount = 0;
  let failedCount = 0;
  const errorMessages = [];

  try {
    const maxArticles = settings.scraper?.maxArticlesPerRun || 15;
    const extractedItems = await adapter.discoverAndExtract({ maxArticles });
    discoveredCount = extractedItems.length;

    for (const item of extractedItems) {
      try {
        if (!item.title || !item.originalUrl) {
          failedCount += 1;
          errorMessages.push('Missing title or canonical URL for scraped item.');
          continue;
        }

        const canonicalUrl = adapter.normalizeUrl(item.originalUrl);

        // Check duplicate in ScrapedArticle OR already-transferred in Main News
        const [existsInScraped, existsInMain] = await Promise.all([
          ScrapedArticle.exists({ originalUrl: canonicalUrl }),
          News.exists({ 'source.originalUrl': canonicalUrl })
        ]);

        if (existsInScraped || existsInMain) {
          duplicateCount += 1;
          continue;
        }

        // Save strictly to ScrapedArticle (NEVER directly into Main News)
        await ScrapedArticle.create({
          sourceName: adapter.name,
          sourceUrl: adapter.baseUrl,
          originalUrl: canonicalUrl,
          title: item.title,
          shortDescription: item.shortDescription || '',
          content: item.content || item.shortDescription || '',
          imageUrl: item.featuredImage?.url || '',
          author: item.author || '',
          categoryName: item.categoryName || 'Tollywood',
          publishedAt: item.publishedAt || null,
          scrapedAt: new Date(),
          scrapeLogId: log._id,
          reviewStatus: 'pending'
        });

        savedCount += 1;
      } catch (itemErr) {
        if (itemErr.code === 11000) {
          duplicateCount += 1;
        } else {
          failedCount += 1;
          errorMessages.push(`Failed saving "${item.title || 'unknown'}": ${itemErr.message}`);
        }
      }
    }

    log.status = 'completed';
    log.completedAt = new Date();
    log.durationMs = Date.now() - startMs;
    log.discoveredCount = discoveredCount;
    log.savedCount = savedCount;
    log.duplicateCount = duplicateCount;
    log.failedCount = failedCount;
    log.errorMessages = errorMessages;
    await log.save();

    return log.toObject();
  } catch (err) {
    log.status = 'failed';
    log.completedAt = new Date();
    log.durationMs = Date.now() - startMs;
    log.discoveredCount = discoveredCount;
    log.savedCount = savedCount;
    log.duplicateCount = duplicateCount;
    log.failedCount = failedCount;
    log.errorMessages = [...errorMessages, err.message];
    await log.save();

    throw err;
  }
}

module.exports = {
  runSingleSourceScrape,
  ensureDefaultScraperSettings
};
