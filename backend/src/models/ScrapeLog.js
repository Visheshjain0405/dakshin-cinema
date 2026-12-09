const mongoose = require('mongoose');

const scrapeLogSchema = new mongoose.Schema(
  {
    sourceName: {
      type: String,
      required: true,
      trim: true
    },
    sourceUrl: {
      type: String,
      required: true,
      trim: true
    },
    status: {
      type: String,
      enum: ['running', 'completed', 'failed'],
      default: 'running',
      index: true
    },
    triggeredBy: {
      type: String,
      enum: ['manual', 'scheduled'],
      default: 'manual'
    },
    startedAt: {
      type: Date,
      default: Date.now,
      index: true
    },
    completedAt: {
      type: Date,
      default: null
    },
    durationMs: {
      type: Number,
      default: 0
    },
    discoveredCount: {
      type: Number,
      default: 0
    },
    savedCount: {
      type: Number,
      default: 0
    },
    duplicateCount: {
      type: Number,
      default: 0
    },
    failedCount: {
      type: Number,
      default: 0
    },
    errorMessages: {
      type: [String],
      default: []
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.models.ScrapeLog || mongoose.model('ScrapeLog', scrapeLogSchema);
