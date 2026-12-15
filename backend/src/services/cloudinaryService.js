const crypto = require('node:crypto');
const axios = require('axios');
const { env } = require('../config/env');

function isCloudinaryConfigured() {
  return Boolean(
    env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret
  );
}

function resolveCloudinaryFolder(subfolder) {
  const rootFolder = (env.cloudinaryFolder || 'dakshin-cinema')
    .replace(/^\/+|\/+$/g, '')
    .trim() || 'dakshin-cinema';

  if (!subfolder || typeof subfolder !== 'string') {
    return rootFolder;
  }

  const safeSub = subfolder
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');

  return safeSub ? `${rootFolder}/${safeSub}` : rootFolder;
}

function signCloudinaryParams(params, apiSecret) {
  const toSign = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');

  return crypto
    .createHash('sha1')
    .update(`${toSign}${apiSecret}`)
    .digest('hex');
}

async function uploadBufferToCloudinary({ buffer, mimeType, subfolder }) {
  if (!isCloudinaryConfigured()) {
    throw new Error('Cloudinary is not configured');
  }

  const folder = resolveCloudinaryFolder(subfolder);
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryParams({ folder, timestamp }, env.cloudinaryApiSecret);
  const fileDataUri = `data:${mimeType};base64,${buffer.toString('base64')}`;

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(env.cloudinaryCloudName)}/image/upload`;

  const response = await axios.post(
    endpoint,
    {
      file: fileDataUri,
      api_key: env.cloudinaryApiKey,
      timestamp,
      folder,
      signature
    },
    { timeout: 25000 }
  );

  const result = response.data || {};
  if (!result.secure_url) {
    throw new Error('Cloudinary upload did not return a secure_url');
  }

  return {
    id: result.public_id,
    url: result.secure_url,
    publicId: result.public_id,
    folder,
    format: result.format || '',
    bytes: result.bytes || buffer.length
  };
}

module.exports = {
  isCloudinaryConfigured,
  resolveCloudinaryFolder,
  signCloudinaryParams,
  uploadBufferToCloudinary
};
