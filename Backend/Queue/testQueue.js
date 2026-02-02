import { addMessageToQueue, getQueueStats } from './messageQueue.js';
import { getQueueHealth } from './queueMonitor.js';

/**
 * Test script to verify queue is working
 */
async function testQueue() {
    console.log('🧪 Testing Message Queue...\n');

    try {
        // Test 1: Add a test message to queue
        console.log('Test 1: Adding test message to queue...');
        const testMessage = {
            senderId: '507f1f77bcf86cd799439011',
            receiverId: '507f1f77bcf86cd799439012',
            message: 'Test message from queue test script',
            tempId: `test_${Date.now()}`,
        };

        const result = await addMessageToQueue(testMessage);
        console.log('✅ Message queued:', result);
        console.log('');

        // Test 2: Get queue stats
        console.log('Test 2: Getting queue statistics...');
        const stats = await getQueueStats();
        console.log('📊 Queue Stats:', stats);
        console.log('');

        // Test 3: Get queue health
        console.log('Test 3: Checking queue health...');
        const health = await getQueueHealth();
        console.log('💚 Queue Health:', health);
        console.log('');

        console.log('✅ All tests passed!');
        console.log('\n💡 Tip: Check your server logs to see the message being processed by the worker.');
        
        process.exit(0);
    } catch (error) {
        console.error('❌ Test failed:', error);
        process.exit(1);
    }
}

// Run tests
testQueue();
