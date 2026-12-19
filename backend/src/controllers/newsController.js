const mongoose = require('mongoose');
const News = require('../models/News');
const Category = require('../models/Category');
const ScrapedArticle = require('../models/ScrapedArticle');
const Movie = require('../models/Movie');
const Celebrity = require('../models/Celebrity');
const {
  generateArticleFromSource,
  generateSeoMetadataOnly
} = require('../services/groqNewsService');
const {
  sanitizeArticleHtml,
  countWordsInHtml,
  addHeadingAnchorsAndToc
} = require('../utils/htmlSanitizer');
const { validateArticleSeo } = require('../services/seoValidationService');
const {
  triggerFrontendRevalidation,
  buildNewsRevalidationPayload
} = require('../services/seoSyncService');
const {
  resolveAutoCanonicalUrl,
  findMatchingInternalRefs,
  enrichArticleHtmlWithLinks
} = require('../services/articleEnrichmentService');
const slugify = require('../utils/slugify');
const { sendSuccess, sendError } = require('../utils/apiResponse');

async function generateUniqueSlug(baseText, excludeId = null) {
  const base = slugify(baseText) || `article-${Date.now()}`;
  let candidate = base;
  let counter = 1;

  while (true) {
    const query = { slug: candidate };
    if (excludeId) query._id = { $ne: excludeId };
    const existing = await News.exists(query);
    if (!existing) return candidate;
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

exports.listNews = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit || '12', 10)));
    const skip = (page - 1) * limit;

    const filter = {};

    if (req.query.trashed === 'true') {
      filter.isTrashed = true;
    } else {
      filter.isTrashed = { $ne: true };
    }

    if (req.query.status && ['draft', 'published'].includes(req.query.status)) {
      filter.status = req.query.status;
    }

    if (req.query.isScraped === 'true') {
      filter['source.isScraped'] = true;
    } else if (req.query.isScraped === 'false') {
      filter['source.isScraped'] = false;
    }

    if (req.query.category) {
      if (mongoose.Types.ObjectId.isValid(req.query.category)) {
        filter.category = req.query.category;
      } else {
        const cat = await Category.findOne({ slug: req.query.category.toLowerCase() }).lean();
        if (cat) {
          filter.category = cat._id;
        } else {
          return sendSuccess(res, [], 'News articles fetched', 200, {
            page,
            limit,
            total: 0,
            totalPages: 0
          });
        }
      }
    }

    if (req.query.search && req.query.search.trim()) {
      const regex = new RegExp(req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { title: regex },
        { shortDescription: regex }
      ];
    }

    if (req.query.dateFrom || req.query.dateTo) {
      filter.createdAt = {};
      if (req.query.dateFrom) filter.createdAt.$gte = new Date(req.query.dateFrom);
      if (req.query.dateTo) filter.createdAt.$lte = new Date(req.query.dateTo);
    }

    const [items, total] = await Promise.all([
      News.find(filter)
        .populate('category', 'name slug')
        .populate('createdBy', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      News.countDocuments(filter)
    ]);

    return sendSuccess(res, items, 'News articles fetched', 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });
  } catch (err) {
    next(err);
  }
};

exports.getNews = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { slug: id.toLowerCase() };

    const article = await News.findOne(query)
      .populate('category', 'name slug')
      .populate('createdBy', 'name email')
      .populate('relatedMovies', '_id title slug posterImage releaseDate language movieStatus publishStatus')
      .populate('relatedCelebrities', '_id displayName fullName slug profileImage professions publishStatus')
      .lean();

    if (!article) {
      return sendError(res, 'News article not found', 404);
    }

    return sendSuccess(res, article, 'News article fetched');
  } catch (err) {
    next(err);
  }
};

const NEWS_POPULATE = [
  { path: 'category', select: 'name slug' },
  { path: 'relatedMovies', select: '_id title slug posterImage releaseDate language movieStatus publishStatus' },
  { path: 'relatedCelebrities', select: '_id displayName fullName slug profileImage professions publishStatus' }
];

async function validateRelatedReferences({ relatedMovies, relatedCelebrities, targetStatus }) {
  const result = {};

  if (relatedMovies !== undefined) {
    const uniqueMovieIds = [...new Set((relatedMovies || []).map((id) => String(id).trim()).filter(Boolean))];
    for (const movieId of uniqueMovieIds) {
      if (!mongoose.Types.ObjectId.isValid(movieId)) {
        return { error: `Invalid related movie ID: ${movieId}` };
      }
    }
    if (uniqueMovieIds.length > 0) {
      const movies = await Movie.find({ _id: { $in: uniqueMovieIds } })
        .select('_id publishStatus')
        .lean();
      if (movies.length !== uniqueMovieIds.length) {
        return { error: 'One or more referenced movies do not exist' };
      }
      if (targetStatus === 'published') {
        const unpublished = movies.find((m) => m.publishStatus !== 'published');
        if (unpublished) {
          return { error: 'Only published movies can be linked to a published article' };
        }
      }
    }
    result.relatedMovies = uniqueMovieIds;
  }

  if (relatedCelebrities !== undefined) {
    const uniqueCelebIds = [...new Set((relatedCelebrities || []).map((id) => String(id).trim()).filter(Boolean))];
    for (const celebId of uniqueCelebIds) {
      if (!mongoose.Types.ObjectId.isValid(celebId)) {
        return { error: `Invalid related celebrity ID: ${celebId}` };
      }
    }
    if (uniqueCelebIds.length > 0) {
      const celebrities = await Celebrity.find({ _id: { $in: uniqueCelebIds } })
        .select('_id publishStatus')
        .lean();
      if (celebrities.length !== uniqueCelebIds.length) {
        return { error: 'One or more referenced celebrities do not exist' };
      }
      if (targetStatus === 'published') {
        const unpublished = celebrities.find((c) => c.publishStatus !== 'published');
        if (unpublished) {
          return { error: 'Only published celebrities can be linked to a published article' };
        }
      }
    }
    result.relatedCelebrities = uniqueCelebIds;
  }

  return { value: result };
}

exports.createNews = async (req, res, next) => {
  try {
    const {
      title,
      slug,
      shortDescription,
      content,
      category,
      status,
      publishedAt,
      featuredImage,
      seo,
      tags,
      authorName,
      canonicalUrl,
      scrapedArticleId,
      relatedMovies,
      relatedCelebrities
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(category)) {
      return sendError(res, 'Valid category ID is required', 400);
    }

    const categoryDoc = await Category.findById(category);
    if (!categoryDoc) {
      return sendError(res, 'Selected category does not exist', 400);
    }

    let scrapedRecord = null;
    if (scrapedArticleId) {
      if (!mongoose.Types.ObjectId.isValid(scrapedArticleId)) {
        return sendError(res, 'Invalid scrapedArticleId', 400);
      }

      scrapedRecord = await ScrapedArticle.findById(scrapedArticleId);
      if (!scrapedRecord) {
        return sendError(res, 'Referenced scraped article not found', 404);
      }

      if (scrapedRecord.reviewStatus === 'transferred' || scrapedRecord.transferredNewsId) {
        return sendError(
          res,
          'This scraped article has already been transferred to Main News.',
          409
        );
      }

      const duplicateByUrl = await News.exists({
        'source.originalUrl': scrapedRecord.originalUrl
      });
      if (duplicateByUrl) {
        return sendError(
          res,
          'A Main News article with this original source URL already exists.',
          409
        );
      }
    }

    const finalSlug = await generateUniqueSlug(slug || title);
    const resolvedPublishedAt =
      status === 'published'
        ? publishedAt
          ? new Date(publishedAt)
          : new Date()
        : null;

    const resolvedStatus = status || 'draft';
    const relatedValidation = await validateRelatedReferences({
      relatedMovies,
      relatedCelebrities,
      targetStatus: resolvedStatus
    });
    if (relatedValidation.error) {
      return sendError(res, relatedValidation.error, 400);
    }

    const refs = await findMatchingInternalRefs({
      categoryId: categoryDoc._id,
      tags: Array.isArray(tags) ? tags : [],
      focusKeyword: seo?.focusKeyword || '',
      secondaryKeywords: seo?.secondaryKeywords || [],
      relatedMovies: relatedValidation.value.relatedMovies || [],
      relatedCelebrities: relatedValidation.value.relatedCelebrities || []
    });

    const enrichedContent = enrichArticleHtmlWithLinks(content, refs);
    const sanitizedContent = addHeadingAnchorsAndToc(sanitizeArticleHtml(enrichedContent));
    const computedWordCount = countWordsInHtml(sanitizedContent);
    const resolvedCanonicalUrl = resolveAutoCanonicalUrl(canonicalUrl, finalSlug);

    const article = await News.create({
      title,
      slug: finalSlug,
      shortDescription: shortDescription || '',
      content: sanitizedContent,
      wordCount: computedWordCount,
      category: categoryDoc._id,
      status: resolvedStatus,
      publishedAt: resolvedPublishedAt,
      featuredImage: featuredImage || { url: '', alt: '', caption: '' },
      seo: seo || { metaTitle: '', metaDescription: '', focusKeyword: '' },
      tags: Array.isArray(tags) ? tags : [],
      authorName: authorName || 'Dakshin Cinema',
      canonicalUrl: resolvedCanonicalUrl,
      scrapedArticleId: scrapedRecord ? scrapedRecord._id : null,
      relatedMovies: relatedValidation.value.relatedMovies || [],
      relatedCelebrities: relatedValidation.value.relatedCelebrities || [],
      source: scrapedRecord
        ? {
            isScraped: true,
            originalUrl: scrapedRecord.originalUrl,
            siteName: scrapedRecord.sourceName || '123Telugu',
            author: scrapedRecord.author || '',
            scrapedAt: scrapedRecord.scrapedAt || null
          }
        : {
            isScraped: false,
            originalUrl: canonicalUrl || '',
            siteName: '',
            author: authorName || '',
            scrapedAt: null
          },
      createdBy: req.admin._id
    });

    // Mark scraped record as transferred ONLY after Main News creation succeeds
    if (scrapedRecord) {
      scrapedRecord.reviewStatus = 'transferred';
      scrapedRecord.transferredNewsId = article._id;
      scrapedRecord.transferredAt = new Date();
      await scrapedRecord.save();
    }

    const populated = await article.populate(NEWS_POPULATE);
    if (populated.status === 'published') {
      void triggerFrontendRevalidation(
        buildNewsRevalidationPayload({
          slug: populated.slug,
          categorySlug: populated.category?.slug,
          relatedMovies: populated.relatedMovies,
          relatedCelebrities: populated.relatedCelebrities
        })
      );
    }
    return sendSuccess(res, populated, 'News article created', 201);
  } catch (err) {
    next(err);
  }
};

exports.updateNews = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 'Invalid article ID', 400);
    }

    const article = await News.findById(id);
    if (!article) {
      return sendError(res, 'News article not found', 404);
    }

    const updates = { ...req.body };

    if (updates.category) {
      if (!mongoose.Types.ObjectId.isValid(updates.category)) {
        return sendError(res, 'Invalid category ID', 400);
      }
      const cat = await Category.findById(updates.category);
      if (!cat) {
        return sendError(res, 'Selected category does not exist', 400);
      }
    }

    if (updates.slug) {
      updates.slug = await generateUniqueSlug(updates.slug, article._id);
    }

    if (updates.status === 'published' && article.status !== 'published' && !updates.publishedAt) {
      updates.publishedAt = article.publishedAt || new Date();
    } else if (updates.status === 'draft') {
      updates.publishedAt = null;
    }

    if (updates.content) {
      const targetCatId = updates.category || article.category;
      const targetMovieIds =
        updates.relatedMovies !== undefined ? updates.relatedMovies : article.relatedMovies || [];
      const targetCelebIds =
        updates.relatedCelebrities !== undefined
          ? updates.relatedCelebrities
          : article.relatedCelebrities || [];
      const targetTags = updates.tags !== undefined ? updates.tags : article.tags || [];
      const targetSeo = updates.seo !== undefined ? updates.seo : article.seo || {};
      const refs = await findMatchingInternalRefs({
        categoryId: targetCatId,
        tags: targetTags,
        focusKeyword: targetSeo?.focusKeyword || '',
        secondaryKeywords: targetSeo?.secondaryKeywords || [],
        relatedMovies: targetMovieIds,
        relatedCelebrities: targetCelebIds,
        excludeNewsId: article._id
      });
      const enriched = enrichArticleHtmlWithLinks(updates.content, refs);
      updates.content = addHeadingAnchorsAndToc(sanitizeArticleHtml(enriched));
      updates.wordCount = countWordsInHtml(updates.content);
    }

    const effectiveSlug = updates.slug || article.slug;
    if (updates.canonicalUrl !== undefined) {
      updates.canonicalUrl = resolveAutoCanonicalUrl(updates.canonicalUrl, effectiveSlug);
    } else if (!article.canonicalUrl || updates.slug) {
      updates.canonicalUrl = resolveAutoCanonicalUrl('', effectiveSlug);
    }

    const targetStatus = updates.status || article.status;
    const shouldValidateRelated =
      updates.relatedMovies !== undefined ||
      updates.relatedCelebrities !== undefined ||
      (updates.status === 'published' && article.status !== 'published');

    if (shouldValidateRelated) {
      const relatedValidation = await validateRelatedReferences({
        relatedMovies:
          updates.relatedMovies !== undefined
            ? updates.relatedMovies
            : (article.relatedMovies || []).map(String),
        relatedCelebrities:
          updates.relatedCelebrities !== undefined
            ? updates.relatedCelebrities
            : (article.relatedCelebrities || []).map(String),
        targetStatus
      });
      if (relatedValidation.error) {
        return sendError(res, relatedValidation.error, 400);
      }
      if (updates.relatedMovies !== undefined) {
        updates.relatedMovies = relatedValidation.value.relatedMovies;
      }
      if (updates.relatedCelebrities !== undefined) {
        updates.relatedCelebrities = relatedValidation.value.relatedCelebrities;
      }
    }

    const wasPublished = article.status === 'published';
    const oldSlug = article.slug;
    const oldCategoryId = article.category ? String(article.category) : null;

    Object.assign(article, updates);
    await article.save();

    const populated = await article.populate(NEWS_POPULATE);
    if (wasPublished || populated.status === 'published') {
      let oldCategorySlug;
      if (oldCategoryId && oldCategoryId !== String(populated.category?._id || '')) {
        const oldCat = await Category.findById(oldCategoryId).select('slug').lean();
        oldCategorySlug = oldCat?.slug;
      }
      void triggerFrontendRevalidation(
        buildNewsRevalidationPayload({
          slug: populated.slug,
          oldSlug,
          categorySlug: populated.category?.slug,
          oldCategorySlug,
          relatedMovies: populated.relatedMovies,
          relatedCelebrities: populated.relatedCelebrities
        })
      );
    }
    return sendSuccess(res, populated, 'News article updated');
  } catch (err) {
    next(err);
  }
};

exports.updateNewsStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 'Invalid article ID', 400);
    }

    const article = await News.findById(id);
    if (!article) {
      return sendError(res, 'News article not found', 404);
    }

    article.status = status;
    article.publishedAt = status === 'published' ? article.publishedAt || new Date() : null;
    await article.save();

    const populated = await article.populate(NEWS_POPULATE);
    void triggerFrontendRevalidation(
      buildNewsRevalidationPayload({
        slug: populated.slug,
        categorySlug: populated.category?.slug,
        relatedMovies: populated.relatedMovies,
        relatedCelebrities: populated.relatedCelebrities
      })
    );
    return sendSuccess(
      res,
      populated,
      status === 'published' ? 'Article published' : 'Article moved to drafts'
    );
  } catch (err) {
    next(err);
  }
};

exports.trashNews = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 'Invalid article ID', 400);
    }

    const article = await News.findByIdAndUpdate(
      id,
      { isTrashed: true, deletedAt: new Date() },
      { new: true }
    ).populate('category', 'name slug');

    if (!article) {
      return sendError(res, 'News article not found', 404);
    }

    if (article.status === 'published') {
      void triggerFrontendRevalidation(
        buildNewsRevalidationPayload({
          slug: article.slug,
          categorySlug: article.category?.slug
        })
      );
    }

    return sendSuccess(res, article, 'News article moved to trash');
  } catch (err) {
    next(err);
  }
};

exports.restoreNews = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 'Invalid article ID', 400);
    }

    const article = await News.findByIdAndUpdate(
      id,
      { isTrashed: false, deletedAt: null },
      { new: true }
    ).populate('category', 'name slug');

    if (!article) {
      return sendError(res, 'News article not found', 404);
    }

    if (article.status === 'published') {
      void triggerFrontendRevalidation(
        buildNewsRevalidationPayload({
          slug: article.slug,
          categorySlug: article.category?.slug
        })
      );
    }

    return sendSuccess(res, article, 'News article restored');
  } catch (err) {
    next(err);
  }
};

exports.regenerateWithAI = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 'Invalid article ID', 400);
    }

    const article = await News.findById(id);
    if (!article) {
      return sendError(res, 'News article not found', 404);
    }

    const sourceId =
      article.scrapedArticleId || article.aiGeneration?.sourceScraperRecordId;
    const scrapedRecord = sourceId ? await ScrapedArticle.findById(sourceId).lean() : null;

    const sourceInput = scrapedRecord || {
      title: article.title,
      shortDescription: article.shortDescription,
      content: article.content,
      sourceName: article.source?.siteName || 'Dakshin Cinema',
      originalUrl: article.source?.originalUrl || '',
      publishedAt: article.publishedAt || article.createdAt
    };

    const aiResult = await generateArticleFromSource(sourceInput);
    const uniqueSlug = await generateUniqueSlug(aiResult.slug || aiResult.title, article._id);

    article.title = aiResult.title;
    article.slug = uniqueSlug;
    article.shortDescription = aiResult.excerpt;
    article.content = aiResult.content;
    article.tags = aiResult.tags;
    article.wordCount = aiResult.wordCount;
    article.needsEditorialInput = aiResult.needsEditorialInput;
    article.internalLinkSuggestions = aiResult.internalLinkSuggestions;
    if (article.featuredImage) {
      article.featuredImage.alt = aiResult.imageAltText || aiResult.title;
    }
    article.seo = {
      metaTitle: aiResult.seoTitle,
      metaDescription: aiResult.metaDescription,
      focusKeyword: aiResult.focusKeyword,
      secondaryKeywords: aiResult.secondaryKeywords
    };
    article.aiGeneration = {
      isAiGenerated: true,
      provider: aiResult.aiMetadata.provider,
      model: aiResult.aiMetadata.model,
      generatedAt: aiResult.aiMetadata.generatedAt,
      sourceScraperRecordId: scrapedRecord?._id || article.aiGeneration?.sourceScraperRecordId || null
    };
    const wasPublished = article.status === 'published';
    // Never auto-publish on regeneration
    if (article.status !== 'draft') {
      article.status = 'draft';
      article.publishedAt = null;
    }

    await article.save();
    const populated = await article.populate('category', 'name slug');
    if (wasPublished) {
      void triggerFrontendRevalidation(
        buildNewsRevalidationPayload({
          slug: populated.slug,
          categorySlug: populated.category?.slug
        })
      );
    }
    return sendSuccess(res, populated, 'Draft regenerated with Groq AI');
  } catch (err) {
    next(err);
  }
};

exports.regenerateSeo = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 'Invalid article ID', 400);
    }

    const article = await News.findById(id);
    if (!article) {
      return sendError(res, 'News article not found', 404);
    }

    const seoResult = await generateSeoMetadataOnly(article);
    const uniqueSlug = await generateUniqueSlug(seoResult.slug, article._id);

    const oldSlug = article.slug;
    article.slug = uniqueSlug;
    article.canonicalUrl = resolveAutoCanonicalUrl('', uniqueSlug);
    article.tags = seoResult.tags;
    article.seo = {
      metaTitle: seoResult.seoTitle,
      metaDescription: seoResult.metaDescription,
      focusKeyword: seoResult.focusKeyword,
      secondaryKeywords: seoResult.secondaryKeywords
    };
    if (seoResult.imageAltText) {
      article.featuredImage = {
        ...(article.featuredImage?.toObject ? article.featuredImage.toObject() : article.featuredImage || {}),
        alt: seoResult.imageAltText
      };
    }

    await article.save();
    const populated = await article.populate(NEWS_POPULATE);
    if (populated.status === 'published') {
      void triggerFrontendRevalidation(
        buildNewsRevalidationPayload({
          slug: populated.slug,
          oldSlug,
          categorySlug: populated.category?.slug,
          relatedMovies: populated.relatedMovies,
          relatedCelebrities: populated.relatedCelebrities
        })
      );
    }
    return sendSuccess(res, populated, 'SEO metadata regenerated (article content preserved)');
  } catch (err) {
    next(err);
  }
};

exports.validateSeo = async (req, res, next) => {
  try {
    const report = validateArticleSeo(req.body || {});
    return sendSuccess(res, report, 'SEO validation report generated');
  } catch (err) {
    next(err);
  }
};

exports.autoEnrichContent = async (req, res, next) => {
  try {
    const {
      content = '',
      category = null,
      tags = [],
      focusKeyword = '',
      secondaryKeywords = [],
      relatedMovies = [],
      relatedCelebrities = [],
      excludeId = null
    } = req.body || {};

    if (!content || typeof content !== 'string' || !content.trim()) {
      return sendError(res, 'Article content is required before auto-enriching', 400);
    }

    const refs = await findMatchingInternalRefs({
      categoryId: category,
      tags: Array.isArray(tags) ? tags : [],
      focusKeyword,
      secondaryKeywords: Array.isArray(secondaryKeywords) ? secondaryKeywords : [],
      relatedMovies: Array.isArray(relatedMovies) ? relatedMovies : [],
      relatedCelebrities: Array.isArray(relatedCelebrities) ? relatedCelebrities : [],
      excludeNewsId: excludeId
    });

    const enriched = enrichArticleHtmlWithLinks(content, refs);
    const finalHtml = addHeadingAnchorsAndToc(sanitizeArticleHtml(enriched));
    const wordCount = countWordsInHtml(finalHtml);

    return sendSuccess(
      res,
      { content: finalHtml, wordCount },
      'Added Table of Contents, Read More links, and Instagram CTA'
    );
  } catch (err) {
    next(err);
  }
};

exports.deleteNews = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 'Invalid article ID', 400);
    }

    const deleted = await News.findByIdAndDelete(id).populate('category', 'slug');
    if (!deleted) {
      return sendError(res, 'News article not found', 404);
    }

    if (deleted.status === 'published') {
      void triggerFrontendRevalidation(
        buildNewsRevalidationPayload({
          slug: deleted.slug,
          categorySlug: deleted.category?.slug
        })
      );
    }

    return sendSuccess(res, { id: deleted._id }, 'News article deleted');
  } catch (err) {
    next(err);
  }
};
