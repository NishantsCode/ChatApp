import dotenv from 'dotenv';

dotenv.config();

// Queue configuration
export const QUEUE_CONFIG = {
    MESSAGE_QUEUE_NAME: process.env.MESSAGE_QUEUE_NAME || 'message:queue',
    CONCURRENCY: parseInt(process.env.MESSAGE_QUEUE_CONCURRENCY) || 5,
    RETRY_ATTEMPTS: parseInt(process.env.MESSAGE_RETRY_ATTEMPTS) || 3,
    RETRY_DELAY: parseInt(process.env.MESSAGE_RETRY_DELAY) || 5000,
};

// Bull queue options
export const QUEUE_OPTIONS = {
    redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT) || 6379,
        password: process.env.REDIS_PASSWORD || undefined,
        db: parseInt(process.env.REDIS_DB) || 0,
    },
    defaultJobOptions: {
        attempts: QUEUE_CONFIG.RETRY_ATTEMPTS,
        backoff: {
            type: 'exponential',
            delay: QUEUE_CONFIG.RETRY_DELAY,
        },
        removeOnComplete: true,
        removeOnFail: false, // Keep failed jobs for debugging
        timeout: 30000, // 30 seconds
    },
    limiter: {
        max: 100, // Max 100 jobs
        duration: 1000, // Per second
    },
};

// Job priorities
export const JOB_PRIORITY = {
    HIGH: 1,
    NORMAL: 2,
    LOW: 3,
};

export default {
    QUEUE_CONFIG,
    QUEUE_OPTIONS,
    JOB_PRIORITY,
};
