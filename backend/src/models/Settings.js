const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      unique: true
    },
    siteName: {
      type: String,
      trim: true,
      default: 'Dakshin Cinema'
    },
    siteDescription: {
      type: String,
      trim: true,
      default: 'South Indian Cinema News Platform'
    },
    scraper: {
      enabled: { type: Boolean, default: false },
      adapterKey: { type: String, trim: true, default: '' },
      targetName: { type: String, trim: true, default: '' },
      targetUrl: { type: String, trim: true, default: '' },
      rateLimitMs: { type: Number, default: 1500 },
      maxArticlesPerRun: { type: Number, default: 15 }
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.models.Settings || mongoose.model('Settings', settingsSchema);
