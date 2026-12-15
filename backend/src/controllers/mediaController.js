const mongoose = require('mongoose');
const Media = require('../models/Media');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const {
  isCloudinaryConfigured,
  uploadBufferToCloudinary
} = require('../services/cloudinaryService');

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif'
]);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

function hasValidImageSignature(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return false;
  }

  switch (mimeType) {
    case 'image/jpeg':
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case 'image/png':
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      );
    case 'image/gif': {
      const header = buffer.subarray(0, 6).toString('ascii');
      return header === 'GIF87a' || header === 'GIF89a';
    }
    case 'image/webp':
      return (
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'image/avif':
      return buffer.subarray(4, 8).toString('ascii') === 'ftyp';
    default:
      return false;
  }
}

exports.uploadImage = async (req, res, next) => {
  try {
    const { filename, mimeType, data, folder } = req.body || {};

    if (!mimeType || !ALLOWED_MIME_TYPES.has(String(mimeType).trim().toLowerCase())) {
      return sendError(
        res,
        'Unsupported image type. Allowed: JPEG, PNG, WebP, GIF, AVIF.',
        400
      );
    }

    const normalizedMime = String(mimeType).trim().toLowerCase();
    if (!data || typeof data !== 'string') {
      return sendError(res, 'Image data is required', 400);
    }

    const base64Body = data.includes('base64,') ? data.split('base64,')[1] : data;
    const buffer = Buffer.from(base64Body, 'base64');

    if (!buffer.length) {
      return sendError(res, 'Uploaded image is empty', 400);
    }

    if (buffer.length > MAX_IMAGE_BYTES) {
      return sendError(res, 'Image exceeds maximum allowed size of 5 MB', 400);
    }

    if (!hasValidImageSignature(buffer, normalizedMime)) {
      return sendError(res, 'Invalid or corrupted image file signature', 400);
    }

    const safeFilename = String(filename || 'image')
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(0, 200);

    if (isCloudinaryConfigured()) {
      const cloudResult = await uploadBufferToCloudinary({
        buffer,
        mimeType: normalizedMime,
        subfolder: folder
      });

      return sendSuccess(
        res,
        {
          id: cloudResult.publicId,
          url: cloudResult.url,
          publicId: cloudResult.publicId,
          folder: cloudResult.folder,
          filename: safeFilename,
          mimeType: normalizedMime,
          size: cloudResult.bytes,
          storage: 'cloudinary'
        },
        'Image uploaded to Cloudinary',
        201
      );
    }

    const media = await Media.create({
      filename: safeFilename,
      mimeType: normalizedMime,
      size: buffer.length,
      data: buffer,
      createdBy: req.admin?._id || null
    });

    const host = req.get('host');
    const url = host
      ? `${req.protocol}://${host}/api/media/${media._id}`
      : `/api/media/${media._id}`;

    return sendSuccess(
      res,
      {
        id: media._id,
        url,
        filename: media.filename,
        mimeType: media.mimeType,
        size: media.size,
        storage: 'mongodb'
      },
      'Image uploaded successfully',
      201
    );
  } catch (err) {
    next(err);
  }
};

exports.getMedia = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 'Media not found', 404);
    }

    const media = await Media.findById(id).select('mimeType size data').lean();
    if (!media || !media.data) {
      return sendError(res, 'Media not found', 404);
    }

    const buffer = Buffer.isBuffer(media.data)
      ? media.data
      : Buffer.from(media.data.buffer || media.data);

    res.setHeader('Content-Type', media.mimeType);
    res.setHeader('Content-Length', String(buffer.length));
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    return res.status(200).send(buffer);
  } catch (err) {
    next(err);
  }
};

exports.hasValidImageSignature = hasValidImageSignature;
exports.MAX_IMAGE_BYTES = MAX_IMAGE_BYTES;
