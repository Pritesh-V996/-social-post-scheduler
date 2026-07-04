const mongoose = require('mongoose');

const postSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true },
    scheduledFor: { type: Date, required: true },
    status: {
      type: String,
      enum: ['draft', 'scheduled', 'published', 'failed'],
      default: 'draft',
    },
    publishedAt: { type: Date },
    jobId: { type: String }, // BullMQ job id, used to cancel/reschedule
  },
  { timestamps: true }
);

module.exports = mongoose.model('Post', postSchema);
