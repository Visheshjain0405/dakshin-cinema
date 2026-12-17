const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const axios = require('axios');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const app = require('../src/app');
const { env } = require('../src/config/env');
const Admin = require('../src/models/Admin');
const Media = require('../src/models/Media');
const { hasValidImageSignature } = require('../src/controllers/mediaController');
const {
  resolveCloudinaryFolder,
  signCloudinaryParams
} = require('../src/services/cloudinaryService');

async function withTestServer(fn) {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

// Minimal valid 1x1 PNG header + bytes (>= 12 bytes)
const VALID_PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52
]);

test('hasValidImageSignature validates magic bytes for supported formats', () => {
  assert.equal(hasValidImageSignature(VALID_PNG_BYTES, 'image/png'), true);
  assert.equal(hasValidImageSignature(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]), 'image/jpeg'), true);
  assert.equal(hasValidImageSignature(Buffer.from('not-an-image-at-all'), 'image/png'), false);
});

test('POST /api/media/upload requires authentication and validates MIME + signature', async () => {
  const originalAdminFindById = Admin.findById;
  const originalMediaCreate = Media.create;
  const originalMediaFindById = Media.findById;
  const prevSecret = env.jwtSecret;
  const prevCloudName = env.cloudinaryCloudName;
  const prevApiKey = env.cloudinaryApiKey;
  const prevApiSecret = env.cloudinaryApiSecret;

  const adminId = new mongoose.Types.ObjectId();
  const mediaId = new mongoose.Types.ObjectId();
  env.jwtSecret = env.jwtSecret || 'test-media-secret';
  env.cloudinaryCloudName = '';
  env.cloudinaryApiKey = '';
  env.cloudinaryApiSecret = '';

  Admin.findById = () => ({
    select: async () => ({ _id: adminId, name: 'Admin', email: 'a@b.com', role: 'admin' })
  });

  let storedMedia = null;
  Media.create = async (doc) => {
    storedMedia = { _id: mediaId, ...doc };
    return storedMedia;
  };
  Media.findById = (id) => ({
    select() { return this; },
    async lean() {
      return String(id) === String(mediaId) ? storedMedia : null;
    }
  });

  const token = jwt.sign({ id: String(adminId) }, env.jwtSecret, { expiresIn: '10m' });

  try {
    await withTestServer(async (baseUrl) => {
      // Unauthenticated -> 401
      const unauth = await fetch(`${baseUrl}/api/media/upload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: 'photo.png',
          mimeType: 'image/png',
          data: VALID_PNG_BYTES.toString('base64')
        })
      });
      assert.equal(unauth.status, 401);

      // Unsupported MIME -> 400
      const badMime = await fetch(`${baseUrl}/api/media/upload`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          filename: 'doc.svg',
          mimeType: 'image/svg+xml',
          data: Buffer.from('<svg></svg>').toString('base64')
        })
      });
      assert.equal(badMime.status, 400);

      // Valid PNG upload -> 201 + GET serves bytes with CORP cross-origin
      const okUpload = await fetch(`${baseUrl}/api/media/upload`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          filename: 'poster.png',
          mimeType: 'image/png',
          data: `data:image/png;base64,${VALID_PNG_BYTES.toString('base64')}`
        })
      });
      assert.equal(okUpload.status, 201);
      const uploaded = await okUpload.json();
      assert.ok(uploaded.data.url.endsWith(`/api/media/${mediaId}`));

      const getRes = await fetch(`${baseUrl}/api/media/${mediaId}`);
      assert.equal(getRes.status, 200);
      assert.equal(getRes.headers.get('content-type'), 'image/png');
      assert.equal(getRes.headers.get('cross-origin-resource-policy'), 'cross-origin');
      const returnedBuf = Buffer.from(await getRes.arrayBuffer());
      assert.deepEqual(returnedBuf, VALID_PNG_BYTES);

      const missingRes = await fetch(`${baseUrl}/api/media/nonexistent-id`);
      assert.equal(missingRes.status, 404);
    });
  } finally {
    Admin.findById = originalAdminFindById;
    Media.create = originalMediaCreate;
    Media.findById = originalMediaFindById;
    env.jwtSecret = prevSecret;
    env.cloudinaryCloudName = prevCloudName;
    env.cloudinaryApiKey = prevApiKey;
    env.cloudinaryApiSecret = prevApiSecret;
  }
});

test('POST /api/media/upload uses Cloudinary under dakshin-cinema folder when configured', async () => {
  const originalAdminFindById = Admin.findById;
  const originalAxiosPost = axios.post;
  const prevSecret = env.jwtSecret;
  const prevCloudName = env.cloudinaryCloudName;
  const prevApiKey = env.cloudinaryApiKey;
  const prevApiSecret = env.cloudinaryApiSecret;
  const prevFolder = env.cloudinaryFolder;

  const adminId = new mongoose.Types.ObjectId();
  env.jwtSecret = env.jwtSecret || 'test-media-secret';
  env.cloudinaryCloudName = 'demo-cloud';
  env.cloudinaryApiKey = '123456';
  env.cloudinaryApiSecret = 'super-secret';
  env.cloudinaryFolder = 'dakshin-cinema';

  Admin.findById = () => ({
    select: async () => ({ _id: adminId, name: 'Admin', email: 'a@b.com', role: 'admin' })
  });

  let capturedCall = null;
  axios.post = async (url, body) => {
    capturedCall = { url, body };
    return {
      data: {
        public_id: 'dakshin-cinema/news/sample123',
        secure_url: 'https://res.cloudinary.com/demo-cloud/image/upload/v1/dakshin-cinema/news/sample123.png',
        format: 'png',
        bytes: 16
      }
    };
  };

  assert.equal(resolveCloudinaryFolder('news'), 'dakshin-cinema/news');
  assert.equal(resolveCloudinaryFolder(), 'dakshin-cinema');
  assert.equal(
    signCloudinaryParams({ folder: 'dakshin-cinema/news', timestamp: 1700000000 }, 'super-secret').length,
    40
  );

  const token = jwt.sign({ id: String(adminId) }, env.jwtSecret, { expiresIn: '10m' });

  try {
    await withTestServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/media/upload`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          filename: 'hero.png',
          mimeType: 'image/png',
          folder: 'news',
          data: `data:image/png;base64,${VALID_PNG_BYTES.toString('base64')}`
        })
      });
      assert.equal(res.status, 201);
      const body = await res.json();
      assert.equal(body.data.storage, 'cloudinary');
      assert.equal(body.data.folder, 'dakshin-cinema/news');
      assert.equal(
        body.data.url,
        'https://res.cloudinary.com/demo-cloud/image/upload/v1/dakshin-cinema/news/sample123.png'
      );
      assert.equal(
        capturedCall.url,
        'https://api.cloudinary.com/v1_1/demo-cloud/image/upload'
      );
      assert.equal(capturedCall.body.folder, 'dakshin-cinema/news');
    });
  } finally {
    Admin.findById = originalAdminFindById;
    axios.post = originalAxiosPost;
    env.jwtSecret = prevSecret;
    env.cloudinaryCloudName = prevCloudName;
    env.cloudinaryApiKey = prevApiKey;
    env.cloudinaryApiSecret = prevApiSecret;
    env.cloudinaryFolder = prevFolder;
  }
});
