const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { uploadImage, getMedia } = require('../controllers/mediaController');

const router = express.Router();

router.post('/upload', requireAuth, express.json({ limit: '8mb' }), uploadImage);
router.get('/:id', getMedia);

module.exports = router;
