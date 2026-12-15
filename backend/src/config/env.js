const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const env = {
  port: parseInt(process.env.PORT || '5050', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || '',
  adminOrigin: process.env.ADMIN_ORIGIN || 'http://localhost:3000',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieName: process.env.COOKIE_NAME || 'dc_admin_token',
  scraperTargetUrl: process.env.SCRAPER_TARGET_URL || '',
  scraperRateLimitMs: parseInt(process.env.SCRAPER_RATE_LIMIT_MS || '1500', 10),
  groqApiKey: process.env.GROQ_API_KEY || '',
  groqModel: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
  frontendUrl: (process.env.FRONTEND_URL || '').trim().replace(/\/+$/, ''),
  revalidationSecret: (process.env.REVALIDATION_SECRET || '').trim(),
  cloudinaryCloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
  cloudinaryApiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
  cloudinaryApiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
  cloudinaryFolder: (process.env.CLOUDINARY_FOLDER || 'dakshin-cinema').trim()
};

function validateEnv() {
  const missing = [];
  if (!env.mongoUri) missing.push('MONGO_URI');
  if (!env.jwtSecret) missing.push('JWT_SECRET');

  if (missing.length > 0) {
    console.warn(
      `[Config] Warning: Missing environment variables: ${missing.join(', ')}. Check your .env file.`
    );
  }
}

module.exports = { env, validateEnv };
