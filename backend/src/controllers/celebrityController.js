const mongoose = require('mongoose');
const Celebrity = require('../models/Celebrity');
const Movie = require('../models/Movie');
const slugify = require('../utils/slugify');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { triggerFrontendRevalidation } = require('../services/seoSyncService');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function generateUniqueCelebritySlug(baseText, excludeId = null) {
  const base = slugify(baseText) || `celebrity-${Date.now()}`;
  let candidate = base;
  let counter = 1;

  while (true) {
    const query = { slug: candidate };
    if (excludeId) query._id = { $ne: excludeId };
    const existing = await Celebrity.exists(query);
    if (!existing) return candidate;
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

exports.listCelebrities = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit || '12', 10)));
    const skip = (page - 1) * limit;

    const filter = {};

    if (req.query.profession) {
      filter.professions = String(req.query.profession).trim();
    }

    if (req.query.isFeatured === 'true') {
      filter.isFeatured = true;
    } else if (req.query.isFeatured === 'false') {
      filter.isFeatured = false;
    }

    if (
      req.query.publishStatus &&
      ['draft', 'published'].includes(req.query.publishStatus)
    ) {
      filter.publishStatus = req.query.publishStatus;
    }

    if (req.query.search && req.query.search.trim()) {
      const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
      filter.$or = [
        { fullName: regex },
        { displayName: regex },
        { birthplace: regex },
        { debutMovie: regex }
      ];
    }

    const [items, total] = await Promise.all([
      Celebrity.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Celebrity.countDocuments(filter)
    ]);

    return sendSuccess(res, items, 'Celebrities fetched', 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });
  } catch (err) {
    next(err);
  }
};

exports.getCelebrity = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { slug: id.toLowerCase() };

    const celebrity = await Celebrity.findOne(query).lean();
    if (!celebrity) {
      return sendError(res, 'Celebrity not found', 404);
    }

    const filmography = await Movie.find({
      $or: [
        { 'cast.celebrity': celebrity._id },
        { 'crew.celebrity': celebrity._id }
      ]
    })
      .select('_id title slug posterImage releaseDate language movieStatus publishStatus')
      .sort({ releaseDate: -1, createdAt: -1 })
      .lean();

    return sendSuccess(res, { ...celebrity, filmography }, 'Celebrity fetched');
  } catch (err) {
    next(err);
  }
};

exports.createCelebrity = async (req, res, next) => {
  try {
    const data = req.body;
    let finalSlug;

    if (data.slug && data.slug.trim()) {
      finalSlug = slugify(data.slug);
      if (!finalSlug) {
        return sendError(res, 'Invalid celebrity slug', 400);
      }
      const existingSlug = await Celebrity.exists({ slug: finalSlug });
      if (existingSlug) {
        return sendError(res, 'A celebrity with this slug already exists', 409);
      }
    } else {
      finalSlug = await generateUniqueCelebritySlug(
        data.displayName || data.fullName
      );
    }

    const celebrity = await Celebrity.create({
      ...data,
      slug: finalSlug,
      dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
      debutYear: data.debutYear ?? null,
      createdBy: req.admin?._id || null
    });

    if (celebrity.publishStatus === 'published') {
      void triggerFrontendRevalidation({ type: 'celebrity', slug: celebrity.slug });
    }
    return sendSuccess(res, celebrity, 'Celebrity created', 201);
  } catch (err) {
    next(err);
  }
};

exports.updateCelebrity = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 'Invalid celebrity ID', 400);
    }

    const existing = await Celebrity.findById(id);
    if (!existing) {
      return sendError(res, 'Celebrity not found', 404);
    }

    const updates = { ...req.body };

    if (updates.slug !== undefined) {
      const normalized = slugify(updates.slug || existing.displayName);
      if (!normalized) {
        return sendError(res, 'Invalid celebrity slug', 400);
      }
      const conflict = await Celebrity.exists({
        slug: normalized,
        _id: { $ne: id }
      });
      if (conflict) {
        return sendError(res, 'A celebrity with this slug already exists', 409);
      }
      updates.slug = normalized;
    }

    if (updates.dateOfBirth !== undefined) {
      updates.dateOfBirth = updates.dateOfBirth
        ? new Date(updates.dateOfBirth)
        : null;
    }

    const updated = await Celebrity.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true
    }).lean();

    if (existing.publishStatus === 'published' || updated.publishStatus === 'published') {
      void triggerFrontendRevalidation({
        type: 'celebrity',
        slug: updated.slug,
        oldSlug: existing.slug !== updated.slug ? existing.slug : undefined
      });
    }
    return sendSuccess(res, updated, 'Celebrity updated');
  } catch (err) {
    next(err);
  }
};

exports.deleteCelebrity = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 'Invalid celebrity ID', 400);
    }

    const deleted = await Celebrity.findByIdAndDelete(id);
    if (!deleted) {
      return sendError(res, 'Celebrity not found', 404);
    }

    // Safely remove dangling cast/crew references from movies
    await Movie.updateMany(
      {
        $or: [{ 'cast.celebrity': id }, { 'crew.celebrity': id }]
      },
      {
        $pull: {
          cast: { celebrity: id },
          crew: { celebrity: id }
        }
      }
    );

    if (deleted.publishStatus === 'published') {
      void triggerFrontendRevalidation({ type: 'celebrity', slug: deleted.slug });
    }
    return sendSuccess(res, { id: deleted._id }, 'Celebrity deleted');
  } catch (err) {
    next(err);
  }
};
