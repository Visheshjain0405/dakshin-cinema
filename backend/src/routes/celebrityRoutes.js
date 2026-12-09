const express = require('express');
const {
  listCelebrities,
  getCelebrity,
  createCelebrity,
  updateCelebrity,
  deleteCelebrity
} = require('../controllers/celebrityController');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createCelebritySchema,
  updateCelebritySchema
} = require('../validators/celebrityValidator');

const router = express.Router();

router.use(requireAuth);

router.get('/', listCelebrities);
router.get('/:id', getCelebrity);
router.post('/', validate(createCelebritySchema), createCelebrity);
router.put('/:id', validate(updateCelebritySchema), updateCelebrity);
router.delete('/:id', deleteCelebrity);

module.exports = router;
