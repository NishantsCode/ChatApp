import Queue from 'bull';
import { QUEUE_CONFIG, QUEUE_OPTIONS, JOB_PRIORITY } from './queueConfig.js';
import latencyTracker from './latencyTracker.js';

// Create message queue
const messageQueue = new Queue(QUEUE_CONFIG.MESSAGE_QUEUE_NAME, QUEUE_OPTIONS);

// Queue event handlers
messageQueue.on('error', (error) => {
    console.error('❌ Queue error:', error);
});

messageQueue.on('waiting', (jobId) => {
    console.log(`⏳ Job ${jobId} is waiting`);
});

messageQueue.on('active', (job) => {
    console.log(`🔄 Job ${job.id} is now active`);
});

messageQueue.on('completed', (job, result) => {
    console.log(`✅ Job ${job.id} completed successfully`);
});

messageQueue.on('failed', (job, err) => {
    console.error(`❌ Job ${job.id} failed:`, err.message);
});

messageQueue.on('stalled', (job) => {
    console.warn(`⚠️  Job ${job.id} stalled`);
});

/**
 * Add a message to the queue
 * @param {Object} messageData - Message data to queue
 * @param {string} messageData.senderId - Sender user ID
 * @param {string} messageData.receiverId - Receiver user ID
 * @param {string} messageData.message - Message text
 * @param {string} messageData.tempId - Temporary ID from client
 * @param {Object} messageData.fileData - Optional file data
 * @param {number} priority - Job priority (optional)
 * @returns {Promise<Object>} Job object
 */
export const addMessageToQueue = async (messageData, priority = JOB_PRIORITY.NORMAL) => {
    const startTime = Date.now();
    
    try {
        const job = await messageQueue.add(
            {
                ...messageData,
                queuedAt: new Date(),
            },
            {
                priority,
                jobId: messageData.tempId || undefined, // Use tempId as jobId for idempotency
            }
        );

        const latency = Date.now() - startTime;
        latencyTracker.record('queueAdd', latency);
        
        console.log(`📨 Message queued: Job ID ${job.id} (${latency}ms)`);
        return {
            success: true,
            jobId: job.id,
            queued: true,
            latency,
        };
    } catch (error) {
        console.error('Error adding message to queue:', error);
        throw error;
    }
};

/**
 * Add multiple messages to queue (bulk operation)
 * @param {Array<Object>} messagesArray - Array of message data objects
 * @returns {Promise<Array>} Array of job objects
 */
export const addBulkMessages = async (messagesArray) => {
    try {
        const jobs = messagesArray.map((messageData) => ({
            data: {
                ...messageData,
                queuedAt: new Date(),
            },
            opts: {
                priority: JOB_PRIORITY.NORMAL,
                jobId: messageData.tempId || undefined,
            },
        }));

        const addedJobs = await messageQueue.addBulk(jobs);
        console.log(`📨 ${addedJobs.length} messages queued in bulk`);
        return addedJobs;
    } catch (error) {
        console.error('Error adding bulk messages to queue:', error);
        throw error;
    }
};

/**
 * Get queue statistics
 * @returns {Promise<Object>} Queue stats
 */
export const getQueueStats = async () => {
    try {
        const [waiting, active, completed, failed, delayed] = await Promise.all([
            messageQueue.getWaitingCount(),
            messageQueue.getActiveCount(),
            messageQueue.getCompletedCount(),
            messageQueue.getFailedCount(),
            messageQueue.getDelayedCount(),
        ]);

        return {
            waiting,
            active,
            completed,
            failed,
            delayed,
            total: waiting + active + completed + failed + delayed,
        };
    } catch (error) {
        console.error('Error getting queue stats:', error);
        throw error;
    }
};

/**
 * Get failed jobs for debugging
 * @param {number} start - Start index
 * @param {number} end - End index
 * @returns {Promise<Array>} Array of failed jobs
 */
export const getFailedJobs = async (start = 0, end = 10) => {
    try {
        const failedJobs = await messageQueue.getFailed(start, end);
        return failedJobs.map((job) => ({
            id: job.id,
            data: job.data,
            failedReason: job.failedReason,
            stacktrace: job.stacktrace,
            attemptsMade: job.attemptsMade,
            timestamp: job.timestamp,
        }));
    } catch (error) {
        console.error('Error getting failed jobs:', error);
        throw error;
    }
};

/**
 * Retry a failed job
 * @param {string} jobId - Job ID to retry
 * @returns {Promise<void>}
 */
export const retryFailedJob = async (jobId) => {
    try {
        const job = await messageQueue.getJob(jobId);
        if (job) {
            await job.retry();
            console.log(`🔄 Job ${jobId} retried`);
        }
    } catch (error) {
        console.error('Error retrying job:', error);
        throw error;
    }
};

/**
 * Clean old jobs from queue
 * @param {number} grace - Grace period in milliseconds
 * @returns {Promise<void>}
 */
export const cleanQueue = async (grace = 24 * 3600 * 1000) => {
    try {
        await messageQueue.clean(grace, 'completed');
        await messageQueue.clean(grace, 'failed');
        console.log('🧹 Queue cleaned');
    } catch (error) {
        console.error('Error cleaning queue:', error);
        throw error;
    }
};

/**
 * Pause the queue
 * @returns {Promise<void>}
 */
export const pauseQueue = async () => {
    try {
        await messageQueue.pause();
        console.log('⏸️  Queue paused');
    } catch (error) {
        console.error('Error pausing queue:', error);
        throw error;
    }
};

/**
 * Resume the queue
 * @returns {Promise<void>}
 */
export const resumeQueue = async () => {
    try {
        await messageQueue.resume();
        console.log('▶️  Queue resumed');
    } catch (error) {
        console.error('Error resuming queue:', error);
        throw error;
    }
};

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('Closing message queue...');
    latencyTracker.printStats();
    await messageQueue.close();
    process.exit(0);
});

export { latencyTracker };
export default messageQueue;
