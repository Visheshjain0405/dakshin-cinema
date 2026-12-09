const mongoose = require('mongoose');
const ScrapeLog = require('../models/ScrapeLog');
const ScrapedArticle = require('../models/ScrapedArticle');
const News = require('../models/News');
const Category = require('../models/Category');
const slugify = require('../utils/slugify');
const { generateArticleFromSource } = require('../services/groqNewsService');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const {
  runSingleSourceScrape,
  ensureDefaultScraperSettings
} = require('../services/scraperService');

exports.getScraperStatus = async (req, res, next) => {
  try {
    const [settings, lastLog, runningJob, pendingCount] = await Promise.all([
      ensureDefaultScraperSettings(),
      ScrapeLog.findOne().sort({ startedAt: -1 }).lean(),
      ScrapeLog.findOne({ status: 'running' }).lean(),
      ScrapedArticle.countDocuments({ reviewStatus: { $in: ['pending', 'selected'] } })
    ]);

    return sendSuccess(
      res,
      {
        configured: true,
        isRunning: Boolean(runningJob),
        pendingReviewCount: pendingCount,
        scraper: settings.scraper,
        lastRun: lastLog || null
      },
      'Scraper status fetched'
    );
  } catch (err) {
    next(err);
  }
};

exports.getScrapeLogs = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit || '15', 10)));
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      ScrapeLog.find().sort({ startedAt: -1 }).skip(skip).limit(limit).lean(),
      ScrapeLog.countDocuments()
    ]);

    return sendSuccess(res, logs, 'Scrape logs fetched', 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });
  } catch (err) {
    next(err);
  }
};

exports.triggerScrape = async (req, res, next) => {
  try {
    const result = await runSingleSourceScrape('manual');
    return sendSuccess(
      res,
      result,
      `Scraping completed: ${result.savedCount} new record(s) added to Scraper News, ${result.duplicateCount} duplicate(s) skipped.`
    );
  } catch (err) {
    next(err);
  }
};

exports.listScrapedArticles = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit || '12', 10)));
    const skip = (page - 1) * limit;

    const filter = {};
    if (
      req.query.status &&
      ['pending', 'selected', 'transferred', 'ignored'].includes(req.query.status)
    ) {
      filter.reviewStatus = req.query.status;
    }

    if (req.query.search && req.query.search.trim()) {
      const regex = new RegExp(
        req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i'
      );
      filter.$or = [{ title: regex }, { shortDescription: regex }];
    }

    const [items, total] = await Promise.all([
      ScrapedArticle.find(filter)
        .sort({ scrapedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ScrapedArticle.countDocuments(filter)
    ]);

    return sendSuccess(res, items, 'Scraper news fetched', 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });
  } catch (err) {
    next(err);
  }
};

exports.getScrapedArticle = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 'Invalid scraped article ID', 400);
    }

    const item = await ScrapedArticle.findById(id).lean();
    if (!item) {
      return sendError(res, 'Scraped article not found', 404);
    }

    return sendSuccess(res, item, 'Scraped article fetched');
  } catch (err) {
    next(err);
  }
};

exports.updateScrapedArticleStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reviewStatus } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 'Invalid scraped article ID', 400);
    }

    if (!['pending', 'selected', 'ignored'].includes(reviewStatus)) {
      return sendError(
        res,
        'reviewStatus must be pending, selected, or ignored',
        400
      );
    }

    const existing = await ScrapedArticle.findById(id);
    if (!existing) {
      return sendError(res, 'Scraped article not found', 404);
    }

    if (existing.reviewStatus === 'transferred') {
      return sendError(
        res,
        'This article has already been transferred to Main News.',
        409
      );
    }

    existing.reviewStatus = reviewStatus;
    await existing.save();

    return sendSuccess(res, existing, 'Scraped article status updated');
  } catch (err) {
    next(err);
  }
};

async function generateUniqueNewsSlug(baseText) {
  const base = slugify(baseText) || `article-${Date.now()}`;
  let candidate = base;
  let counter = 1;
  while (await News.exists({ slug: candidate })) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
}

async function resolveCategoryIdForTransfer(categoryName = 'Tollywood') {
  const normalized = (categoryName || '').trim().toLowerCase();
  if (normalized) {
    const match = await Category.findOne({
      $or: [{ slug: slugify(normalized) }, { name: new RegExp(`^${normalized}$`, 'i') }]
    }).lean();
    if (match) return match._id;
  }
  const tollywood = await Category.findOne({ slug: 'tollywood' }).lean();
  if (tollywood) return tollywood._id;
  const anyCat = await Category.findOne({ isActive: true }).lean();
  if (anyCat) return anyCat._id;
  const created = await Category.create({
    name: 'Tollywood',
    slug: 'tollywood',
    description: 'Telugu cinema news, updates, and reviews'
  });
  return created._id;
}

exports.postScrapedToMainNews = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 'Invalid scraped article ID', 400);
    }

    const scraped = await ScrapedArticle.findById(id);
    if (!scraped) {
      return sendError(res, 'Scraped article not found', 404);
    }

    if (scraped.reviewStatus === 'transferred' || scraped.transferredNewsId) {
      return sendError(
        res,
        'This scraped article has already been transferred to Main News.',
        409
      );
    }

    const duplicateByUrl = await News.exists({
      'source.originalUrl': scraped.originalUrl
    });
    if (duplicateByUrl) {
      return sendError(
        res,
        'A Main News article with this original source URL already exists.',
        409
      );
    }

    // 1. Generate original editorial draft via Groq AI (if this fails, nothing is saved/transferred)
    const aiResult = await generateArticleFromSource(scraped);

    // 2. Resolve category & unique slug
    const [categoryId, uniqueSlug] = await Promise.all([
      resolveCategoryIdForTransfer(scraped.categoryName),
      generateUniqueNewsSlug(aiResult.slug || aiResult.title)
    ]);

    // 3. Create Main News record strictly as status = 'draft'
    const draftArticle = await News.create({
      title: aiResult.title,
      slug: uniqueSlug,
      shortDescription: aiResult.excerpt,
      content: aiResult.content,
      category: categoryId,
      status: 'draft',
      publishedAt: null,
      featuredImage: {
        url: scraped.imageUrl || '',
        alt: aiResult.imageAltText || aiResult.title,
        caption: '',
        title: aiResult.title
      },
      seo: {
        metaTitle: aiResult.seoTitle,
        metaDescription: aiResult.metaDescription,
        focusKeyword: aiResult.focusKeyword,
        secondaryKeywords: aiResult.secondaryKeywords
      },
      wordCount: aiResult.wordCount,
      needsEditorialInput: aiResult.needsEditorialInput,
      internalLinkSuggestions: aiResult.internalLinkSuggestions,
      tags: aiResult.tags,
      authorName: 'Dakshin Cinema',
      canonicalUrl: '',
      scrapedArticleId: scraped._id,
      aiGeneration: {
        isAiGenerated: true,
        provider: aiResult.aiMetadata.provider,
        model: aiResult.aiMetadata.model,
        generatedAt: aiResult.aiMetadata.generatedAt,
        sourceScraperRecordId: scraped._id
      },
      source: {
        isScraped: true,
        originalUrl: scraped.originalUrl,
        siteName: scraped.sourceName || '123Telugu',
        author: scraped.author || '',
        scrapedAt: scraped.scrapedAt || null
      },
      createdBy: req.admin._id
    });

    // 4. Mark scraper record as transferred ONLY after successful draft creation
    scraped.reviewStatus = 'transferred';
    scraped.transferredNewsId = draftArticle._id;
    scraped.transferredAt = new Date();
    await scraped.save();

    const populated = await draftArticle.populate('category', 'name slug');
    return sendSuccess(
      res,
      populated,
      'AI-generated draft created in Main News',
      201
    );
  } catch (err) {
    next(err);
  }
};
