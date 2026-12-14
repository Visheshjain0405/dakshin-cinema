const mongoose = require('mongoose');

const mediaSchema = new mongoose.Schema(
  {
    filename: {
      type: String,
      trim: true,
      required: true,
      maxlength: 255
    },
    mimeType: {
      type: String,
      trim: true,
      required: true,
      enum: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
    },
    size: {
      type: Number,
      required: true,
      min: 1
    },
    data: {
      type: Buffer,
      required: true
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

module.exports = mongoose.models.Media || mongoose.model('Media', mediaSchema);
