const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  listPublicNews,
  getPublicNewsBySlug,
  listPublicCategories,
  listPublicCelebrities,
  getPublicCelebrityBySlug,
  listPublicMovies,
  getPublicMovieBySlug
} = require('../controllers/publicController');
const validate = require('../middleware/validate');
const {
  publicNewsQuerySchema,
  publicPaginationQuerySchema
} = require('../validators/publicValidator');

const router = express.Router();

const publicReadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false
});

router.use(publicReadLimiter);

router.get('/news', validate(publicNewsQuerySchema, 'query'), listPublicNews);
router.get('/news/:slug', getPublicNewsBySlug);
router.get('/categories', listPublicCategories);
router.get(
  '/celebrities',
  validate(publicPaginationQuerySchema, 'query'),
  listPublicCelebrities
);
router.get('/celebrities/:slug', getPublicCelebrityBySlug);
router.get(
  '/movies',
  validate(publicPaginationQuerySchema, 'query'),
  listPublicMovies
);
router.get('/movies/:slug', getPublicMovieBySlug);

module.exports = router;
