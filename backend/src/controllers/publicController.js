const mongoose = require('mongoose');
const News = require('../models/News');
const Category = require('../models/Category');
const Celebrity = require('../models/Celebrity');
const Movie = require('../models/Movie');
const { sendSuccess, sendError } = require('../utils/apiResponse');

const PUBLIC_NEWS_SELECT =
  '_id title slug shortDescription content category status publishedAt createdAt updatedAt featuredImage seo wordCount tags authorName canonicalUrl relatedMovies relatedCelebrities';

const PUBLIC_RELATED_NEWS_SELECT =
  '_id title slug shortDescription category status publishedAt createdAt featuredImage seo wordCount authorName';

const PUBLIC_CATEGORY_SELECT = '_id name slug description';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

exports.listPublicNews = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const skip = (page - 1) * limit;

    const searchQuery = req.query.q ? String(req.query.q).trim() : '';
    if (searchQuery && searchQuery.length < 2) {
      return sendSuccess(res, [], 'Published news fetched', 200, {
        page,
        limit,
        total: 0,
        totalPages: 0
      });
    }

    const filter = {
      status: 'published',
      isTrashed: { $ne: true }
    };

    if (req.query.category) {
      const categoryQuery = String(req.query.category).trim();
      const cat = mongoose.Types.ObjectId.isValid(categoryQuery)
        ? await Category.findOne({ _id: categoryQuery, isActive: true })
            .select('_id')
            .lean()
        : await Category.findOne({
            slug: categoryQuery.toLowerCase(),
            isActive: true
          })
            .select('_id')
            .lean();

      if (!cat) {
        return sendSuccess(res, [], 'Published news fetched', 200, {
          page,
          limit,
          total: 0,
          totalPages: 0
        });
      }

      filter.category = cat._id;
    }

    if (searchQuery) {
      const searchRegex = new RegExp(escapeRegex(searchQuery), 'i');
      const matchingCategories = await Category.find({
        isActive: true,
        $or: [{ name: searchRegex }, { slug: searchRegex }]
      })
        .select('_id')
        .lean();

      const searchOr = [
        { title: searchRegex },
        { shortDescription: searchRegex },
        { content: searchRegex },
        { tags: searchRegex },
        { 'seo.focusKeyword': searchRegex },
        { 'seo.secondaryKeywords': searchRegex }
      ];

      if (matchingCategories.length > 0) {
        searchOr.push({
          category: { $in: matchingCategories.map((c) => c._id) }
        });
      }

      filter.$or = searchOr;
    }

    const [items, total] = await Promise.all([
      News.find(filter)
        .select(PUBLIC_NEWS_SELECT)
        .populate('category', 'name slug')
        .sort({ publishedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      News.countDocuments(filter)
    ]);

    return sendSuccess(res, items, 'Published news fetched', 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });
  } catch (err) {
    next(err);
  }
};

exports.listPublicCategories = async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true })
      .select(PUBLIC_CATEGORY_SELECT)
      .sort({ name: 1 })
      .lean();

    return sendSuccess(res, categories, 'Categories fetched');
  } catch (err) {
    next(err);
  }
};

exports.getPublicNewsBySlug = async (req, res, next) => {
  try {
    const rawSlug = String(req.params.slug || '').trim().toLowerCase();
    if (!rawSlug || rawSlug.length > 200) {
      return sendError(res, 'Article not found', 404);
    }

    const article = await News.findOne({
      slug: rawSlug,
      status: 'published',
      isTrashed: { $ne: true }
    })
      .select(PUBLIC_NEWS_SELECT)
      .populate('category', 'name slug')
      .populate({
        path: 'relatedMovies',
        match: { publishStatus: 'published' },
        select: '_id title slug posterImage releaseDate language movieStatus'
      })
      .populate({
        path: 'relatedCelebrities',
        match: { publishStatus: 'published' },
        select: '_id displayName fullName slug profileImage professions'
      })
      .lean();

    if (!article) {
      return sendError(res, 'Article not found', 404);
    }

    return sendSuccess(
      res,
      {
        ...article,
        relatedMovies: Array.isArray(article.relatedMovies)
          ? article.relatedMovies.filter(Boolean)
          : [],
        relatedCelebrities: Array.isArray(article.relatedCelebrities)
          ? article.relatedCelebrities.filter(Boolean)
          : []
      },
      'Published article fetched'
    );
  } catch (err) {
    next(err);
  }
};

const PUBLIC_CELEBRITY_SELECT =
  '_id fullName displayName slug profileImage professions shortBiography dateOfBirth birthplace height nationality debutMovie debutYear socialLinks gallery seo isFeatured createdAt updatedAt';

const PUBLIC_MOVIE_SELECT =
  '_id title slug posterImage backdropImage shortDescription fullSynopsis releaseDate language genres runtimeMinutes certification productionHouse budget boxOfficeCollection movieStatus cast crew rating trailerUrl officialWebsite gallery seo isFeatured createdAt updatedAt';

function filterPublishedCredits(movie) {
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

async function findPrioritizedRelatedNews({ explicitFilter, candidateTagNames = [], limit = 6 }) {
  const baseFilter = {
    status: 'published',
    isTrashed: { $ne: true }
  };

  const explicitMatches = await News.find({
    ...baseFilter,
    ...explicitFilter
  })
    .select(PUBLIC_RELATED_NEWS_SELECT)
    .populate('category', 'name slug')
    .sort({ publishedAt: -1, createdAt: -1 })
    .limit(limit)
    .lean();

  const seenIds = new Set();
  const results = [];
  for (const item of explicitMatches) {
    const idStr = String(item._id);
    if (!seenIds.has(idStr)) {
      seenIds.add(idStr);
      results.push(item);
    }
  }

  const remaining = limit - results.length;
  if (remaining <= 0) {
    return results;
  }

  const validTagNames = [...new Set(
    candidateTagNames
      .map((name) => String(name || '').trim())
      .filter((name) => name.length >= 3)
  )];

  if (validTagNames.length === 0) {
    return results;
  }

  const tagRegexes = validTagNames.map((name) => new RegExp(`^${escapeRegex(name)}$`, 'i'));
  const fallbackMatches = await News.find({
    ...baseFilter,
    ...(results.length > 0 ? { _id: { $nin: results.map((item) => item._id) } } : {}),
    tags: { $in: tagRegexes }
  })
    .select(PUBLIC_RELATED_NEWS_SELECT)
    .populate('category', 'name slug')
    .sort({ publishedAt: -1, createdAt: -1 })
    .limit(remaining)
    .lean();

  for (const item of fallbackMatches) {
    const idStr = String(item._id);
    if (!seenIds.has(idStr) && results.length < limit) {
      seenIds.add(idStr);
      results.push(item);
    }
  }

  return results;
}

exports.listPublicCelebrities = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const skip = (page - 1) * limit;

    const filter = { publishStatus: 'published' };

    if (req.query.profession) {
      filter.professions = String(req.query.profession).trim();
    }

    if (req.query.q) {
      const regex = new RegExp(escapeRegex(String(req.query.q).trim()), 'i');
      filter.$or = [
        { fullName: regex },
        { displayName: regex },
        { birthplace: regex }
      ];
    }

    const [items, total] = await Promise.all([
      Celebrity.find(filter)
        .select(PUBLIC_CELEBRITY_SELECT)
        .sort({ isFeatured: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Celebrity.countDocuments(filter)
    ]);

    return sendSuccess(res, items, 'Published celebrities fetched', 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });
  } catch (err) {
    next(err);
  }
};

exports.getPublicCelebrityBySlug = async (req, res, next) => {
  try {
    const rawSlug = String(req.params.slug || '').trim().toLowerCase();
    if (!rawSlug || rawSlug.length > 200) {
      return sendError(res, 'Celebrity not found', 404);
    }

    const celebrity = await Celebrity.findOne({
      slug: rawSlug,
      publishStatus: 'published'
    })
      .select(PUBLIC_CELEBRITY_SELECT)
      .lean();

    if (!celebrity) {
      return sendError(res, 'Celebrity not found', 404);
    }

    const [rawFilmography, relatedNews] = await Promise.all([
      Movie.find({
        publishStatus: 'published',
        $or: [
          { 'cast.celebrity': celebrity._id },
          { 'crew.celebrity': celebrity._id }
        ]
      })
        .select('_id title slug posterImage releaseDate language movieStatus rating cast crew')
        .sort({ releaseDate: -1, createdAt: -1 })
        .lean(),
      findPrioritizedRelatedNews({
        explicitFilter: { relatedCelebrities: celebrity._id },
        candidateTagNames: [celebrity.displayName, celebrity.fullName],
        limit: 6
      })
    ]);

    const celebIdStr = String(celebrity._id);
    const seenMovieIds = new Set();
    const filmography = [];
    for (const m of rawFilmography) {
      const mId = String(m._id);
      if (seenMovieIds.has(mId)) continue;
      seenMovieIds.add(mId);

      const castEntry = Array.isArray(m.cast)
        ? m.cast.find((c) => String(c.celebrity) === celebIdStr)
        : null;
      const crewRoles = Array.isArray(m.crew)
        ? m.crew
            .filter((c) => String(c.celebrity) === celebIdStr)
            .map((c) => c.department)
            .filter(Boolean)
        : [];

      filmography.push({
        _id: m._id,
        title: m.title,
        slug: m.slug,
        posterImage: m.posterImage,
        releaseDate: m.releaseDate,
        language: m.language,
        movieStatus: m.movieStatus,
        rating: m.rating,
        characterName: castEntry?.characterName || '',
        roleType: castEntry?.roleType || '',
        crewRoles
      });
    }

    return sendSuccess(
      res,
      { ...celebrity, filmography, relatedNews },
      'Published celebrity fetched'
    );
  } catch (err) {
    next(err);
  }
};

exports.listPublicMovies = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const skip = (page - 1) * limit;

    const filter = { publishStatus: 'published' };

    if (req.query.movieStatus) {
      filter.movieStatus = String(req.query.movieStatus).trim();
    }

    if (req.query.language) {
      filter.language = new RegExp(
        `^${escapeRegex(String(req.query.language).trim())}$`,
        'i'
      );
    }

    if (req.query.genre) {
      filter.genres = new RegExp(escapeRegex(String(req.query.genre).trim()), 'i');
    }

    if (req.query.q) {
      const regex = new RegExp(escapeRegex(String(req.query.q).trim()), 'i');
      filter.$or = [
        { title: regex },
        { shortDescription: regex },
        { productionHouse: regex }
      ];
    }

    const [items, total] = await Promise.all([
      Movie.find(filter)
        .select(PUBLIC_MOVIE_SELECT)
        .populate({
          path: 'cast.celebrity',
          match: { publishStatus: 'published' },
          select: '_id displayName fullName slug profileImage professions'
        })
        .populate({
          path: 'crew.celebrity',
          match: { publishStatus: 'published' },
          select: '_id displayName fullName slug profileImage professions'
        })
        .sort({ isFeatured: -1, releaseDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Movie.countDocuments(filter)
    ]);

    return sendSuccess(
      res,
      items.map(filterPublishedCredits),
      'Published movies fetched',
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

exports.getPublicMovieBySlug = async (req, res, next) => {
  try {
    const rawSlug = String(req.params.slug || '').trim().toLowerCase();
    if (!rawSlug || rawSlug.length > 240) {
      return sendError(res, 'Movie not found', 404);
    }

    const movie = await Movie.findOne({
      slug: rawSlug,
      publishStatus: 'published'
    })
      .select(PUBLIC_MOVIE_SELECT)
      .populate({
        path: 'cast.celebrity',
        match: { publishStatus: 'published' },
        select: '_id displayName fullName slug profileImage professions'
      })
      .populate({
        path: 'crew.celebrity',
        match: { publishStatus: 'published' },
        select: '_id displayName fullName slug profileImage professions'
      })
      .lean();

    if (!movie) {
      return sendError(res, 'Movie not found', 404);
    }

    const cleanedMovie = filterPublishedCredits(movie);
    const castCelebrityIds = cleanedMovie.cast
      .map((entry) => entry.celebrity?._id)
      .filter(Boolean);

    const [relatedNews, relatedMovies] = await Promise.all([
      findPrioritizedRelatedNews({
        explicitFilter: { relatedMovies: movie._id },
        candidateTagNames: [movie.title],
        limit: 6
      }),
      castCelebrityIds.length > 0
        ? Movie.find({
            _id: { $ne: movie._id },
            publishStatus: 'published',
            'cast.celebrity': { $in: castCelebrityIds }
          })
            .select('_id title slug posterImage releaseDate language movieStatus rating')
            .sort({ isFeatured: -1, releaseDate: -1, createdAt: -1 })
            .limit(4)
            .lean()
        : Promise.resolve([])
    ]);

    return sendSuccess(
      res,
      { ...cleanedMovie, relatedNews, relatedMovies },
      'Published movie fetched'
    );
  } catch (err) {
    next(err);
  }
};
