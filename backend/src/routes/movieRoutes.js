const express = require('express');
const {
  listMovies,
  getMovie,
  createMovie,
  updateMovie,
  deleteMovie
} = require('../controllers/movieController');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createMovieSchema,
  updateMovieSchema
} = require('../validators/movieValidator');

const router = express.Router();

router.use(requireAuth);

router.get('/', listMovies);
router.get('/:id', getMovie);
router.post('/', validate(createMovieSchema), createMovie);
router.put('/:id', validate(updateMovieSchema), updateMovie);
router.delete('/:id', deleteMovie);

module.exports = router;
