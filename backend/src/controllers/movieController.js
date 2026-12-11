const mongoose = require('mongoose');
const Movie = require('../models/Movie');
const Celebrity = require('../models/Celebrity');
const slugify = require('../utils/slugify');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { triggerFrontendRevalidation } = require('../services/seoSyncService');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function generateUniqueMovieSlug(baseText, excludeId = null) {
  const base = slugify(baseText) || `movie-${Date.now()}`;
  let candidate = base;
  let counter = 1;

  while (true) {
    const query = { slug: candidate };
    if (excludeId) query._id = { $ne: excludeId };
    const existing = await Movie.exists(query);
    if (!existing) return candidate;
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

async function validateCelebrityReferences(cast = [], crew = []) {
  const ids = [
    ...cast.map((c) => c.celebrity),
    ...crew.map((c) => c.celebrity)
  ].filter(Boolean);

  if (ids.length === 0) return { valid: true };

  for (const id of ids) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return { valid: false, message: `Invalid celebrity reference ID: ${id}` };
    }
  }

  const uniqueIds = [...new Set(ids.map((id) => String(id)))];
  const foundCount = await Celebrity.countDocuments({
    _id: { $in: uniqueIds }
  });

  if (foundCount !== uniqueIds.length) {
    return {
      valid: false,
      message: 'One or more referenced celebrities do not exist'
    };
  }

  return { valid: true };
}

function sanitizePopulatedCredits(movie) {
  if (!movie) return movie;
  return {
    ...movie,
    cast: Array.isArray(movie.cast)
      ? movie.cast.filter((entry) => entry && entry.celebrity)
      : [],
    crew: Array.isArray(movie.crew)
      ? movie.crew.filter((entry) => entry && entry.celebrity)
      : []
  };
}

exports.listMovies = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit || '12', 10)));
    const skip = (page - 1) * limit;

    const filter = {};

    if (req.query.movieStatus) {
      filter.movieStatus = String(req.query.movieStatus).trim();
    }

    if (
      req.query.publishStatus &&
      ['draft', 'published'].includes(req.query.publishStatus)
    ) {
      filter.publishStatus = req.query.publishStatus;
    }

    if (req.query.language && req.query.language.trim()) {
      filter.language = new RegExp(
        `^${escapeRegex(req.query.language.trim())}$`,
        'i'
      );
    }

    if (req.query.genre && req.query.genre.trim()) {
      filter.genres = new RegExp(escapeRegex(req.query.genre.trim()), 'i');
    }

    if (req.query.isFeatured === 'true') {
      filter.isFeatured = true;
    } else if (req.query.isFeatured === 'false') {
      filter.isFeatured = false;
    }

    if (req.query.search && req.query.search.trim()) {
      const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
      filter.$or = [
        { title: regex },
        { shortDescription: regex },
        { productionHouse: regex },
        { language: regex }
      ];
    }

    const [items, total] = await Promise.all([
      Movie.find(filter)
        .populate('cast.celebrity', 'displayName fullName slug profileImage professions')
        .populate('crew.celebrity', 'displayName fullName slug profileImage professions')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Movie.countDocuments(filter)
    ]);

    return sendSuccess(
      res,
      items.map(sanitizePopulatedCredits),
      'Movies fetched',
      200,
      {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    );
  } catch (err) {
    next(err);
  }
};

exports.getMovie = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { slug: id.toLowerCase() };

    const movie = await Movie.findOne(query)
      .populate('cast.celebrity', 'displayName fullName slug profileImage professions')
      .populate('crew.celebrity', 'displayName fullName slug profileImage professions')
      .lean();

    if (!movie) {
      return sendError(res, 'Movie not found', 404);
    }

    return sendSuccess(res, sanitizePopulatedCredits(movie), 'Movie fetched');
  } catch (err) {
    next(err);
  }
};

exports.createMovie = async (req, res, next) => {
  try {
    const data = req.body;

    const refCheck = await validateCelebrityReferences(data.cast, data.crew);
    if (!refCheck.valid) {
      return sendError(res, refCheck.message, 400);
    }

    let finalSlug;
    if (data.slug && data.slug.trim()) {
      finalSlug = slugify(data.slug);
      if (!finalSlug) {
        return sendError(res, 'Invalid movie slug', 400);
      }
      const existingSlug = await Movie.exists({ slug: finalSlug });
      if (existingSlug) {
        return sendError(res, 'A movie with this slug already exists', 409);
      }
    } else {
      finalSlug = await generateUniqueMovieSlug(data.title);
    }

    const movie = await Movie.create({
      ...data,
      slug: finalSlug,
      releaseDate: data.releaseDate ? new Date(data.releaseDate) : null,
      createdBy: req.admin?._id || null
    });

    const populated = await Movie.findById(movie._id)
      .populate('cast.celebrity', 'displayName fullName slug profileImage professions')
      .populate('crew.celebrity', 'displayName fullName slug profileImage professions')
      .lean();

    if (populated.publishStatus === 'published') {
      void triggerFrontendRevalidation({ type: 'movie', slug: populated.slug });
    }
    return sendSuccess(res, sanitizePopulatedCredits(populated), 'Movie created', 201);
  } catch (err) {
    next(err);
  }
};

exports.updateMovie = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 'Invalid movie ID', 400);
    }

    const existing = await Movie.findById(id);
    if (!existing) {
      return sendError(res, 'Movie not found', 404);
    }

    const updates = { ...req.body };

    if (updates.cast || updates.crew) {
      const refCheck = await validateCelebrityReferences(
        updates.cast || [],
        updates.crew || []
      );
      if (!refCheck.valid) {
        return sendError(res, refCheck.message, 400);
      }
    }

    if (updates.slug !== undefined) {
      const normalized = slugify(updates.slug || existing.title);
      if (!normalized) {
        return sendError(res, 'Invalid movie slug', 400);
      }
      const conflict = await Movie.exists({
        slug: normalized,
        _id: { $ne: id }
      });
      if (conflict) {
        return sendError(res, 'A movie with this slug already exists', 409);
      }
      updates.slug = normalized;
    }

    if (updates.releaseDate !== undefined) {
      updates.releaseDate = updates.releaseDate
        ? new Date(updates.releaseDate)
        : null;
    }

    const updated = await Movie.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true
    })
      .populate('cast.celebrity', 'displayName fullName slug profileImage professions')
      .populate('crew.celebrity', 'displayName fullName slug profileImage professions')
      .lean();

    if (existing.publishStatus === 'published' || updated.publishStatus === 'published') {
      void triggerFrontendRevalidation({
        type: 'movie',
        slug: updated.slug,
        oldSlug: existing.slug !== updated.slug ? existing.slug : undefined
      });
    }
    return sendSuccess(res, sanitizePopulatedCredits(updated), 'Movie updated');
  } catch (err) {
    next(err);
  }
};

exports.deleteMovie = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 'Invalid movie ID', 400);
    }

    const deleted = await Movie.findByIdAndDelete(id);
    if (!deleted) {
      return sendError(res, 'Movie not found', 404);
    }

    if (deleted.publishStatus === 'published') {
      void triggerFrontendRevalidation({ type: 'movie', slug: deleted.slug });
    }
    return sendSuccess(res, { id: deleted._id }, 'Movie deleted');
  } catch (err) {
    next(err);
  }
};
