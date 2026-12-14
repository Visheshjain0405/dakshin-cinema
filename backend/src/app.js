const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');

const { env } = require('./config/env');
const { sendSuccess } = require('./utils/apiResponse');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const newsRoutes = require('./routes/newsRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const scraperRoutes = require('./routes/scraperRoutes');
const publicRoutes = require('./routes/publicRoutes');
const celebrityRoutes = require('./routes/celebrityRoutes');
const movieRoutes = require('./routes/movieRoutes');
const mediaRoutes = require('./routes/mediaRoutes');

const app = express();

// Trust first proxy (Render/reverse proxy) for accurate client IPs & rate limiting
app.set('trust proxy', 1);

const allowedAdminOrigins = String(env.adminOrigin || '')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

// Security & Core Middleware
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // Allow server-to-server / non-browser requests with no Origin header
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (allowedAdminOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true
  })
);
app.use(cookieParser());
// Mount media routes before the 2MB global JSON parser so 5MB image uploads use their own 8MB parser
app.use('/api/media', mediaRoutes);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Global Rate Limiter
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false
  })
);

// Health Check
app.get('/api/health', (req, res) => {
  return sendSuccess(
    res,
    {
      status: 'ok',
      environment: env.nodeEnv,
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString()
    },
    'Dakshin Cinema V1 API is running'
  );
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/scraper', scraperRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/celebrities', celebrityRoutes);
app.use('/api/movies', movieRoutes);

// 404 & Centralized Error Handler
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
