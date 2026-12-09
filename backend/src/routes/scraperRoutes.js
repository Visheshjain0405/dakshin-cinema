const express = require('express');
const {
  getScraperStatus,
  getScrapeLogs,
  triggerScrape,
  listScrapedArticles,
  getScrapedArticle,
  updateScrapedArticleStatus,
  postScrapedToMainNews
} = require('../controllers/scraperController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);
router.get('/status', getScraperStatus);
router.get('/logs', getScrapeLogs);
router.post('/run', triggerScrape);
router.get('/articles', listScrapedArticles);
router.get('/articles/:id', getScrapedArticle);
router.patch('/articles/:id/status', updateScrapedArticleStatus);
router.post('/articles/:id/post-to-main', postScrapedToMainNews);

module.exports = router;
