const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  login,
  logout,
  getMe,
  updateProfile,
  changePassword
} = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  loginSchema,
  updateProfileSchema,
  changePasswordSchema
} = require('../validators/authValidator');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again after 15 minutes.'
  }
});

router.post('/login', loginLimiter, validate(loginSchema), login);
router.post('/logout', logout);
router.get('/me', requireAuth, getMe);
router.put('/profile', requireAuth, validate(updateProfileSchema), updateProfile);
router.put('/change-password', requireAuth, validate(changePasswordSchema), changePassword);

module.exports = router;
