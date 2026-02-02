import messageQueue from './messageQueue.js';
import { getQueueStats, getFailedJobs } from './messageQueue.js';

/**
 * Get comprehensive queue health status
 * @returns {Promise<Object>} Health status
 */
export const getQueueHealth = async () => {
    try {
        const stats = await getQueueStats();
        const isPaused = await messageQueue.isPaused();
        
        // Calculate health score
        const totalJobs = stats.waiting + stats.active + stats.delayed;
        const healthScore = stats.failed === 0 && totalJobs < 1000 ? 'healthy' : 
                           stats.failed < 10 && totalJobs < 5000 ? 'warning' : 'critical';

        return {
            status: healthScore,
            isPaused,
            stats,
            timestamp: new Date(),
        };
    } catch (error) {
        console.error('Error getting queue health:', error);
        return {
            status: 'error',
            error: error.message,
            timestamp: new Date(),
        };
    }
};

/**
 * Get detailed queue metrics
 * @returns {Promise<Object>} Detailed metrics
 */
export const getQueueMetrics = async () => {
    try {
        const stats = await getQueueStats();
        const failedJobs = await getFailedJobs(0, 5);
        const isPaused = await messageQueue.isPaused();

        return {
            stats,
            isPaused,
            recentFailures: failedJobs,
            timestamp: new Date(),
        };
    } catch (error) {
        console.error('Error getting queue metrics:', error);
        throw error;
    }
};

/**
 * Monitor queue and log stats periodically
 * @param {number} intervalMs - Monitoring interval in milliseconds
 */
export const startQueueMonitoring = (intervalMs = 60000) => {
    console.log(`📊 Starting queue monitoring (interval: ${intervalMs}ms)...`);

    const monitorInterval = setInterval(async () => {
        try {
            const health = await getQueueHealth();
            
            console.log('\n📊 Queue Health Report:');
            console.log(`   Status: ${health.status.toUpperCase()}`);
            console.log(`   Paused: ${health.isPaused ? 'Yes' : 'No'}`);
            console.log(`   Waiting: ${health.stats.waiting}`);
            console.log(`   Active: ${health.stats.active}`);
            console.log(`   Completed: ${health.stats.completed}`);
            console.log(`   Failed: ${health.stats.failed}`);
            console.log(`   Delayed: ${health.stats.delayed}`);
            console.log(`   Total: ${health.stats.total}\n`);

            // Alert if queue is unhealthy
            if (health.status === 'critical') {
                console.error('🚨 ALERT: Queue is in critical state!');
            } else if (health.status === 'warning') {
                console.warn('⚠️  WARNING: Queue health is degraded');
            }
        } catch (error) {
            console.error('Error in queue monitoring:', error);
        }
    }, intervalMs);

    // Store interval ID for cleanup
    global.queueMonitorInterval = monitorInterval;

    return monitorInterval;
};

/**
 * Stop queue monitoring
 */
export const stopQueueMonitoring = () => {
    if (global.queueMonitorInterval) {
        clearInterval(global.queueMonitorInterval);
        console.log('📊 Queue monitoring stopped');
    }
};

/**
 * Get queue dashboard data
 * @returns {Promise<Object>} Dashboard data
 */
export const getQueueDashboard = async () => {
    try {
        const [health, metrics] = await Promise.all([
            getQueueHealth(),
            getQueueMetrics(),
        ]);

        return {
            health,
            metrics,
            timestamp: new Date(),
        };
    } catch (error) {
        console.error('Error getting queue dashboard:', error);
        throw error;
    }
};

export default {
    getQueueHealth,
    getQueueMetrics,
    startQueueMonitoring,
    stopQueueMonitoring,
    getQueueDashboard,
};
