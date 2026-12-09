const mongoose = require('mongoose');

const newsSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Article title is required'],
      trim: true,
      maxlength: 300
    },
    slug: {
      type: String,
      required: [true, 'Article slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true
    },
    shortDescription: {
      type: String,
      trim: true,
      default: '',
      maxlength: 600
    },
    content: {
      type: String,
      required: [true, 'Article content is required']
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
      index: true
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'draft',
      index: true
    },
    publishedAt: {
      type: Date,
      default: null,
      index: true
    },
    featuredImage: {
      url: { type: String, trim: true, default: '' },
      alt: { type: String, trim: true, default: '' },
      caption: { type: String, trim: true, default: '' },
      title: { type: String, trim: true, default: '' }
    },
    seo: {
      metaTitle: { type: String, trim: true, default: '' },
      metaDescription: { type: String, trim: true, default: '' },
      focusKeyword: { type: String, trim: true, default: '' },
      secondaryKeywords: { type: [String], default: [] }
    },
    wordCount: {
      type: Number,
      default: 0
    },
    needsEditorialInput: {
      type: Boolean,
      default: false
    },
    internalLinkSuggestions: {
      type: [String],
      default: []
    },
    tags: {
      type: [String],
      default: []
    },
    authorName: {
      type: String,
      trim: true,
      default: ''
    },
    canonicalUrl: {
      type: String,
      trim: true,
      default: ''
    },
    scrapedArticleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ScrapedArticle',
      default: null,
      index: true
    },
    relatedMovies: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Movie'
      }
    ],
    relatedCelebrities: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Celebrity'
      }
    ],
    aiGeneration: {
      isAiGenerated: { type: Boolean, default: false, index: true },
      provider: { type: String, trim: true, default: '' },
      model: { type: String, trim: true, default: '' },
      generatedAt: { type: Date, default: null },
      sourceScraperRecordId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ScrapedArticle',
        default: null
      }
    },
    source: {
      isScraped: { type: Boolean, default: false, index: true },
      originalUrl: { type: String, trim: true, default: '' },
      siteName: { type: String, trim: true, default: '' },
      author: { type: String, trim: true, default: '' },
      scrapedAt: { type: Date, default: null }
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null
    },
    isTrashed: {
      type: Boolean,
      default: false,
      index: true
    },
    deletedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

newsSchema.index({ title: 'text', shortDescription: 'text', content: 'text' });
newsSchema.index(
  { 'source.originalUrl': 1 },
  {
    unique: true,
    partialFilterExpression: {
      'source.originalUrl': { $type: 'string', $gt: '' }
    }
  }
);

module.exports = mongoose.models.News || mongoose.model('News', newsSchema);
