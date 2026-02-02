/**
 * Latency Tracker for Message Queue System
 * Tracks and logs latency for different operations
 */

class LatencyTracker {
    constructor() {
        this.metrics = {
            queueAdd: [],
            workerProcess: [],
            mongoSave: [],
            socketEmit: [],
            endToEnd: []
        };
        this.maxSamples = 100; // Keep last 100 samples
    }

    /**
     * Record latency for an operation
     * @param {string} operation - Operation name
     * @param {number} latency - Latency in milliseconds
     */
    record(operation, latency) {
        if (this.metrics[operation]) {
            this.metrics[operation].push({
                latency,
                timestamp: new Date()
            });

            // Keep only last maxSamples
            if (this.metrics[operation].length > this.maxSamples) {
                this.metrics[operation].shift();
            }
        }
    }

    /**
     * Get statistics for an operation
     * @param {string} operation - Operation name
     * @returns {Object} Statistics
     */
    getStats(operation) {
        const samples = this.metrics[operation];
        if (!samples || samples.length === 0) {
            return null;
        }

        const latencies = samples.map(s => s.latency);
        const sum = latencies.reduce((a, b) => a + b, 0);
        const avg = sum / latencies.length;
        const min = Math.min(...latencies);
        const max = Math.max(...latencies);
        
        // Calculate percentiles
        const sorted = [...latencies].sort((a, b) => a - b);
        const p50 = sorted[Math.floor(sorted.length * 0.5)];
        const p95 = sorted[Math.floor(sorted.length * 0.95)];
        const p99 = sorted[Math.floor(sorted.length * 0.99)];

        return {
            count: samples.length,
            avg: avg.toFixed(2),
            min,
            max,
            p50,
            p95,
            p99
        };
    }

    /**
     * Get all statistics
     * @returns {Object} All statistics
     */
    getAllStats() {
        return {
            queueAdd: this.getStats('queueAdd'),
            workerProcess: this.getStats('workerProcess'),
            mongoSave: this.getStats('mongoSave'),
            socketEmit: this.getStats('socketEmit'),
            endToEnd: this.getStats('endToEnd')
        };
    }

    /**
     * Print statistics to console
     */
    printStats() {
        console.log('\n' + '='.repeat(70));
        console.log('📊 LATENCY STATISTICS');
        console.log('='.repeat(70));

        const stats = this.getAllStats();

        console.log('\n  Queue Add (User Wait Time):');
        if (stats.queueAdd) {
            console.log(`  ├─ Average:  ${stats.queueAdd.avg}ms`);
            console.log(`  ├─ Min:      ${stats.queueAdd.min}ms`);
            console.log(`  ├─ Max:      ${stats.queueAdd.max}ms`);
            console.log(`  ├─ P50:      ${stats.queueAdd.p50}ms`);
            console.log(`  ├─ P95:      ${stats.queueAdd.p95}ms`);
            console.log(`  ├─ P99:      ${stats.queueAdd.p99}ms`);
            console.log(`  └─ Samples:  ${stats.queueAdd.count}`);
        } else {
            console.log('  └─ No data');
        }

        console.log('\n  Worker Processing (Background):');
        if (stats.workerProcess) {
            console.log(`  ├─ Average:  ${stats.workerProcess.avg}ms`);
            console.log(`  ├─ Min:      ${stats.workerProcess.min}ms`);
            console.log(`  ├─ Max:      ${stats.workerProcess.max}ms`);
            console.log(`  ├─ P50:      ${stats.workerProcess.p50}ms`);
            console.log(`  ├─ P95:      ${stats.workerProcess.p95}ms`);
            console.log(`  ├─ P99:      ${stats.workerProcess.p99}ms`);
            console.log(`  └─ Samples:  ${stats.workerProcess.count}`);
        } else {
            console.log('  └─ No data');
        }

        console.log('\n  MongoDB Save:');
        if (stats.mongoSave) {
            console.log(`  ├─ Average:  ${stats.mongoSave.avg}ms`);
            console.log(`  ├─ Min:      ${stats.mongoSave.min}ms`);
            console.log(`  ├─ Max:      ${stats.mongoSave.max}ms`);
            console.log(`  ├─ P50:      ${stats.mongoSave.p50}ms`);
            console.log(`  ├─ P95:      ${stats.mongoSave.p95}ms`);
            console.log(`  └─ Samples:  ${stats.mongoSave.count}`);
        } else {
            console.log('  └─ No data');
        }

        console.log('\n  Socket.IO Emit:');
        if (stats.socketEmit) {
            console.log(`  ├─ Average:  ${stats.socketEmit.avg}ms`);
            console.log(`  ├─ Min:      ${stats.socketEmit.min}ms`);
            console.log(`  ├─ Max:      ${stats.socketEmit.max}ms`);
            console.log(`  └─ Samples:  ${stats.socketEmit.count}`);
        } else {
            console.log('  └─ No data');
        }

        console.log('\n  End-to-End (Total):');
        if (stats.endToEnd) {
            console.log(`  ├─ Average:  ${stats.endToEnd.avg}ms`);
            console.log(`  ├─ Min:      ${stats.endToEnd.min}ms`);
            console.log(`  ├─ Max:      ${stats.endToEnd.max}ms`);
            console.log(`  ├─ P50:      ${stats.endToEnd.p50}ms`);
            console.log(`  ├─ P95:      ${stats.endToEnd.p95}ms`);
            console.log(`  └─ Samples:  ${stats.endToEnd.count}`);
        } else {
            console.log('  └─ No data');
        }

        console.log('\n' + '='.repeat(70));
        console.log('\n');
    }

    /**
     * Reset all metrics
     */
    reset() {
        this.metrics = {
            queueAdd: [],
            workerProcess: [],
            mongoSave: [],
            socketEmit: [],
            endToEnd: []
        };
    }

    /**
     * Start periodic stats printing
     * @param {number} intervalMs - Interval in milliseconds
     */
    startPeriodicPrint(intervalMs = 60000) {
        this.printInterval = setInterval(() => {
            this.printStats();
        }, intervalMs);
    }

    /**
     * Stop periodic stats printing
     */
    stopPeriodicPrint() {
        if (this.printInterval) {
            clearInterval(this.printInterval);
        }
    }
}

// Create singleton instance
const latencyTracker = new LatencyTracker();

export default latencyTracker;
