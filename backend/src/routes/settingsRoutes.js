const express = require('express');
const { getSettings, updateSettings } = require('../controllers/settingsController');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { updateSettingsSchema } = require('../validators/settingsValidator');

const router = express.Router();

router.use(requireAuth);
router.get('/', getSettings);
router.put('/', validate(updateSettingsSchema), updateSettings);

module.exports = router;
