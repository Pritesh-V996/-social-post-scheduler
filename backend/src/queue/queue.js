const { Queue } = require('bullmq');
const IORedis = require('ioredis');

const connection = new IORedis({
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: Number(process.env.REDIS_PORT) || 6379,
  maxRetriesPerRequest: null, // required by BullMQ
});

const postQueue = new Queue('post-publish', { connection });

/**
 * Schedules a post to be "published" at a future time.
 * delay is in milliseconds from now.
 */
async function schedulePostJob(postId, delayMs) {
  const job = await postQueue.add(
    'publish-post',
    { postId },
    {
      delay: Math.max(delayMs, 0),
      attempts: 3, // retry up to 3 times on failure
      backoff: {
        type: 'exponential',
        delay: 5000, // 5s, 10s, 20s...
      },
      removeOnComplete: true,
      removeOnFail: false, // keep failed jobs for debugging/audit
    }
  );
  return job.id;
}

async function cancelPostJob(jobId) {
  if (!jobId) return;
  const job = await postQueue.getJob(jobId);
  if (job) {
    await job.remove();
  }
}

module.exports = { postQueue, connection, schedulePostJob, cancelPostJob };
