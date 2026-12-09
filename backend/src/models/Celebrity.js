const mongoose = require('mongoose');

const CELEBRITY_PROFESSIONS = [
  'Actor',
  'Actress',
  'Director',
  'Producer',
  'Writer',
  'Music Director',
  'Cinematographer',
  'Editor',
  'Other'
];

const galleryItemSchema = new mongoose.Schema(
  {
    url: { type: String, trim: true, required: true },
    alt: { type: String, trim: true, default: '' },
    caption: { type: String, trim: true, default: '' }
  },
  { _id: false }
);

const celebritySchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      maxlength: 160
    },
    displayName: {
      type: String,
      required: [true, 'Display name is required'],
      trim: true,
      maxlength: 160
    },
    slug: {
      type: String,
      required: [true, 'Slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true
    },
    profileImage: {
      url: { type: String, trim: true, required: [true, 'Profile image URL is required'] },
      alt: { type: String, trim: true, default: '' }
    },
    professions: {
      type: [
        {
          type: String,
          enum: CELEBRITY_PROFESSIONS
        }
      ],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one profession is required'
      },
      index: true
    },
    shortBiography: {
      type: String,
      required: [true, 'Short biography is required'],
      trim: true,
      maxlength: 3000
    },
    dateOfBirth: {
      type: Date,
      default: null
    },
    birthplace: {
      type: String,
      trim: true,
      default: '',
      maxlength: 160
    },
    height: {
      type: String,
      trim: true,
      default: '',
      maxlength: 60
    },
    nationality: {
      type: String,
      trim: true,
      default: '',
      maxlength: 100
    },
    debutMovie: {
      type: String,
      trim: true,
      default: '',
      maxlength: 200
    },
    debutYear: {
      type: Number,
      default: null
    },
    socialLinks: {
      instagram: { type: String, trim: true, default: '' },
      x: { type: String, trim: true, default: '' },
      youtube: { type: String, trim: true, default: '' },
      website: { type: String, trim: true, default: '' }
    },
    gallery: {
      type: [galleryItemSchema],
      default: []
    },
    seo: {
      metaTitle: { type: String, trim: true, default: '', maxlength: 160 },
      metaDescription: { type: String, trim: true, default: '', maxlength: 320 },
      canonicalUrl: { type: String, trim: true, default: '', maxlength: 500 }
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true
    },
    publishStatus: {
      type: String,
      enum: ['draft', 'published'],
      default: 'draft',
      index: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null
    }
  },
  {
    timestamps: true
  }
);

celebritySchema.index({ fullName: 'text', displayName: 'text', birthplace: 'text' });

module.exports =
  mongoose.models.Celebrity || mongoose.model('Celebrity', celebritySchema);
module.exports.CELEBRITY_PROFESSIONS = CELEBRITY_PROFESSIONS;
