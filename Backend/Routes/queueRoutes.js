import express from 'express';
import { 
    getQueueStats, 
    getFailedJobs, 
    retryFailedJob, 
    cleanQueue,
    pauseQueue,
    resumeQueue
} from '../Queue/messageQueue.js';
import { getQueueHealth, getQueueDashboard } from '../Queue/queueMonitor.js';
import isLogin from '../Middleware/islogin.js';

const router = express.Router();

// Get queue statistics
router.get('/stats', isLogin, async (req, res) => {
    try {
        const stats = await getQueueStats();
        res.status(200).json({
            success: true,
            stats
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error getting queue stats',
            error: error.message
        });
    }
});

// Get queue health
router.get('/health', isLogin, async (req, res) => {
    try {
        const health = await getQueueHealth();
        res.status(200).json({
            success: true,
            health
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error getting queue health',
            error: error.message
        });
    }
});

// Get queue dashboard
router.get('/dashboard', isLogin, async (req, res) => {
    try {
        const dashboard = await getQueueDashboard();
        res.status(200).json({
            success: true,
            dashboard
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error getting queue dashboard',
            error: error.message
        });
    }
});

// Get failed jobs
router.get('/failed', isLogin, async (req, res) => {
    try {
        const { start = 0, end = 10 } = req.query;
        const failedJobs = await getFailedJobs(parseInt(start), parseInt(end));
        res.status(200).json({
            success: true,
            failedJobs
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error getting failed jobs',
            error: error.message
        });
    }
});

// Retry a failed job
router.post('/retry/:jobId', isLogin, async (req, res) => {
    try {
        const { jobId } = req.params;
        await retryFailedJob(jobId);
        res.status(200).json({
            success: true,
            message: 'Job retried successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error retrying job',
            error: error.message
        });
    }
});

// Clean old jobs
router.post('/clean', isLogin, async (req, res) => {
    try {
        const { grace = 24 * 3600 * 1000 } = req.body; // Default 24 hours
        await cleanQueue(grace);
        res.status(200).json({
            success: true,
            message: 'Queue cleaned successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error cleaning queue',
            error: error.message
        });
    }
});

// Pause queue
router.post('/pause', isLogin, async (req, res) => {
    try {
        await pauseQueue();
        res.status(200).json({
            success: true,
            message: 'Queue paused successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error pausing queue',
            error: error.message
        });
    }
});

// Resume queue
router.post('/resume', isLogin, async (req, res) => {
    try {
        await resumeQueue();
        res.status(200).json({
            success: true,
            message: 'Queue resumed successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error resuming queue',
            error: error.message
        });
    }
});

export default router;
