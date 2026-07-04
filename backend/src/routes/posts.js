const express = require('express');
const Post = require('../models/Post');
const { requireAuth, requireRole } = require('../middleware/auth');
const { schedulePostJob, cancelPostJob } = require('../queue/queue');

const router = express.Router();

// All routes below require a valid JWT
router.use(requireAuth);

// GET /api/posts - list all posts belonging to the logged-in user
router.get('/', async (req, res) => {
  try {
    const posts = await Post.find({ owner: req.user.id }).sort({ scheduledFor: 1 });
    res.json(posts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch posts' });
  }
});

// POST /api/posts - create + schedule a new post (admin only)
router.post('/', requireRole('admin'), async (req, res) => {
  try {
    const { content, scheduledFor } = req.body;
    if (!content || !scheduledFor) {
      return res.status(400).json({ error: 'content and scheduledFor are required' });
    }

    const scheduledDate = new Date(scheduledFor);
    if (isNaN(scheduledDate.getTime())) {
      return res.status(400).json({ error: 'scheduledFor must be a valid date' });
    }

    const post = await Post.create({
      owner: req.user.id,
      content,
      scheduledFor: scheduledDate,
      status: 'scheduled',
    });

    const delayMs = scheduledDate.getTime() - Date.now();
    const jobId = await schedulePostJob(post._id.toString(), delayMs);

    post.jobId = jobId;
    await post.save();

    res.status(201).json(post);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create and schedule post' });
  }
});

// DELETE /api/posts/:id - cancel a scheduled post (admin only)
router.delete('/:id', requireRole('admin'), async (req, res) => {
  try {
    const post = await Post.findOne({ _id: req.params.id, owner: req.user.id });
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    if (post.status === 'scheduled') {
      await cancelPostJob(post.jobId);
    }

    await post.deleteOne();
    res.json({ message: 'Post deleted and any pending job cancelled' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete post' });
  }
});

module.exports = router;
