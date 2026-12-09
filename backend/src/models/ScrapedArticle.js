const mongoose = require('mongoose');

const scrapedArticleSchema = new mongoose.Schema(
  {
    sourceName: {
      type: String,
      required: true,
      trim: true,
      default: '123Telugu'
    },
    sourceUrl: {
      type: String,
      trim: true,
      default: 'https://www.123telugu.com'
    },
    originalUrl: {
      type: String,
      required: [true, 'Original canonical URL is required'],
      unique: true,
      trim: true,
      index: true
    },
    title: {
      type: String,
      required: [true, 'Scraped title is required'],
      trim: true,
      maxlength: 300
    },
    shortDescription: {
      type: String,
      trim: true,
      default: '',
      maxlength: 600
    },
    content: {
      type: String,
      default: ''
    },
    imageUrl: {
      type: String,
      trim: true,
      default: ''
    },
    author: {
      type: String,
      trim: true,
      default: ''
    },
    categoryName: {
      type: String,
      trim: true,
      default: 'Tollywood'
    },
    publishedAt: {
      type: Date,
      default: null
    },
    scrapedAt: {
      type: Date,
      default: Date.now,
      index: true
    },
    scrapeLogId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ScrapeLog',
      default: null
    },
    reviewStatus: {
      type: String,
      enum: ['pending', 'selected', 'transferred', 'ignored'],
      default: 'pending',
      index: true
    },
    transferredNewsId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'News',
      default: null
    },
    transferredAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

scrapedArticleSchema.index({ title: 'text', shortDescription: 'text' });

module.exports =
  mongoose.models.ScrapedArticle ||
  mongoose.model('ScrapedArticle', scrapedArticleSchema);
