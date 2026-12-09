const mongoose = require('mongoose');

const MOVIE_STATUSES = ['Upcoming', 'Released', 'Postponed', 'Cancelled'];
const RATING_SOURCE_TYPES = ['Editorial', 'Critics', 'None'];

const galleryItemSchema = new mongoose.Schema(
  {
    url: { type: String, trim: true, required: true },
    alt: { type: String, trim: true, default: '' },
    caption: { type: String, trim: true, default: '' }
  },
  { _id: false }
);

const castMemberSchema = new mongoose.Schema(
  {
    celebrity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Celebrity',
      required: [true, 'Celebrity reference is required for cast entry']
    },
    characterName: {
      type: String,
      trim: true,
      default: '',
      maxlength: 160
    },
    castOrder: {
      type: Number,
      default: 1,
      min: 1
    },
    roleType: {
      type: String,
      enum: ['Lead', 'Supporting'],
      default: 'Lead'
    }
  },
  { _id: false }
);

const crewMemberSchema = new mongoose.Schema(
  {
    celebrity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Celebrity',
      required: [true, 'Celebrity reference is required for crew entry']
    },
    department: {
      type: String,
      trim: true,
      required: [true, 'Crew department/role is required'],
      maxlength: 120
    }
  },
  { _id: false }
);

const movieSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Movie title is required'],
      trim: true,
      maxlength: 240
    },
    slug: {
      type: String,
      required: [true, 'Movie slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true
    },
    posterImage: {
      url: { type: String, trim: true, default: '' },
      alt: { type: String, trim: true, default: '' }
    },
    backdropImage: {
      url: { type: String, trim: true, default: '' },
      alt: { type: String, trim: true, default: '' }
    },
    shortDescription: {
      type: String,
      trim: true,
      default: '',
      maxlength: 600
    },
    fullSynopsis: {
      type: String,
      trim: true,
      default: '',
      maxlength: 10000
    },
    releaseDate: {
      type: Date,
      default: null,
      index: true
    },
    language: {
      type: String,
      trim: true,
      required: [true, 'Language is required'],
      maxlength: 80,
      index: true
    },
    genres: {
      type: [String],
      default: []
    },
    runtimeMinutes: {
      type: Number,
      default: null,
      min: 1
    },
    certification: {
      type: String,
      trim: true,
      default: '',
      maxlength: 30
    },
    productionHouse: {
      type: String,
      trim: true,
      default: '',
      maxlength: 200
    },
    budget: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120
    },
    boxOfficeCollection: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120
    },
    movieStatus: {
      type: String,
      enum: MOVIE_STATUSES,
      default: 'Upcoming',
      index: true
    },
    publishStatus: {
      type: String,
      enum: ['draft', 'published'],
      default: 'draft',
      index: true
    },
    cast: {
      type: [castMemberSchema],
      default: []
    },
    crew: {
      type: [crewMemberSchema],
      default: []
    },
    rating: {
      value: { type: Number, default: null, min: 0, max: 10 },
      scale: { type: Number, default: 10, min: 1, max: 100 },
      sourceType: {
        type: String,
        enum: RATING_SOURCE_TYPES,
        default: 'Editorial'
      },
      ratingCount: { type: Number, default: null, min: 0 }
    },
    trailerUrl: {
      type: String,
      trim: true,
      default: ''
    },
    officialWebsite: {
      type: String,
      trim: true,
      default: ''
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

movieSchema.index(
  { title: 'text', shortDescription: 'text', productionHouse: 'text' },
  { default_language: 'english', language_override: 'textSearchLanguage' }
);

module.exports = mongoose.models.Movie || mongoose.model('Movie', movieSchema);
module.exports.MOVIE_STATUSES = MOVIE_STATUSES;
module.exports.RATING_SOURCE_TYPES = RATING_SOURCE_TYPES;
