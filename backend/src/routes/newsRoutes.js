const express = require('express');
const {
  listNews,
  getNews,
  createNews,
  updateNews,
  updateNewsStatus,
  trashNews,
  restoreNews,
  regenerateWithAI,
  regenerateSeo,
  validateSeo,
  autoEnrichContent,
  deleteNews
} = require('../controllers/newsController');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createNewsSchema,
  updateNewsSchema,
  updateStatusSchema
} = require('../validators/newsValidator');

const router = express.Router();

router.use(requireAuth);

router.get('/', listNews);
router.get('/:id', getNews);
router.post('/validate-seo', validateSeo);
router.post('/auto-enrich', autoEnrichContent);
router.post('/', validate(createNewsSchema), createNews);
router.put('/:id', validate(updateNewsSchema), updateNews);
router.patch('/:id/status', validate(updateStatusSchema), updateNewsStatus);
router.patch('/:id/trash', trashNews);
router.patch('/:id/restore', restoreNews);
router.post('/:id/regenerate-ai', regenerateWithAI);
router.post('/:id/regenerate-seo', regenerateSeo);
router.delete('/:id', deleteNews);

module.exports = router;
