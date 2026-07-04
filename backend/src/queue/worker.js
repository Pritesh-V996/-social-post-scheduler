require('dotenv').config();
const mongoose = require('mongoose');
const { Worker } = require('bullmq');
const { connection } = require('./queue');
const Post = require('../models/Post');

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log('[worker] Connected to MongoDB'))
  .catch((err) => {
    console.error('[worker] MongoDB connection error:', err);
    process.exit(1);
  });

/**
 * Simulates "publishing" a post. In a real system, this is where you'd
 * call the actual social media platform APIs (Twitter/LinkedIn/etc).
 * Here we just flip the status - the point is proving the queue/retry
 * mechanics work correctly.
 */
const worker = new Worker(
  'post-publish',
  async (job) => {
    const { postId } = job.data;
    const post = await Post.findById(postId);

    if (!post) {
      throw new Error(`Post ${postId} not found - cannot publish`);
    }

    // Simulate occasional failure to prove retry logic works (~10% of the time)
    if (Math.random() < 0.1) {
      throw new Error('Simulated publish failure (network/provider error)');
    }

    post.status = 'published';
    post.publishedAt = new Date();
    await post.save();

    return { postId, publishedAt: post.publishedAt };
  },
  { connection, concurrency: 5 }
);

worker.on('completed', (job) => {
  console.log(`[worker] Job ${job.id} completed - post ${job.data.postId} published`);
});

worker.on('failed', async (job, err) => {
  console.error(`[worker] Job ${job.id} failed (attempt ${job.attemptsMade}):`, err.message);

  // If all retry attempts are exhausted, mark the post as failed
  if (job.attemptsMade >= job.opts.attempts) {
    await Post.findByIdAndUpdate(job.data.postId, { status: 'failed' });
    console.error(`[worker] Post ${job.data.postId} marked as failed after ${job.attemptsMade} attempts`);
  }
});

console.log('[worker] Post-publish worker started, waiting for jobs...');
