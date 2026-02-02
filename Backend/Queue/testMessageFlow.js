/**
 * Test script to verify message queue flow
 * Run this to test if messages are being processed correctly
 */

import { addMessageToQueue } from './messageQueue.js';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const testMessageFlow = async () => {
    try {
        console.log('🧪 Starting message flow test...\n');

        // Connect to MongoDB
        console.log('📦 Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGO_URL);
        console.log('✅ Connected to MongoDB\n');

        // Test data
        const testMessage = {
            senderId: '60d5ec49f1b2c72b8c8e4a1a', // Replace with actual user ID
            receiverId: '60d5ec49f1b2c72b8c8e4a1b', // Replace with actual user ID
            message: 'Test message from queue test script',
            tempId: `test_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        };

        console.log('📝 Test message data:');
        console.log(JSON.stringify(testMessage, null, 2));
        console.log('');

        // Add to queue
        console.log('📤 Adding message to queue...');
        const result = await addMessageToQueue(testMessage);
        console.log('✅ Message added to queue:');
        console.log(JSON.stringify(result, null, 2));
        console.log('');

        console.log('⏳ Waiting for message to be processed (5 seconds)...');
        await new Promise(resolve => setTimeout(resolve, 5000));

        console.log('✅ Test completed!');
        console.log('');
        console.log('📋 Next steps:');
        console.log('1. Check backend console for message processing logs');
        console.log('2. Check MongoDB for the saved message');
        console.log('3. Check if messageSent event was emitted');
        console.log('');

        process.exit(0);
    } catch (error) {
        console.error('❌ Test failed:', error);
        process.exit(1);
    }
};

// Run test
testMessageFlow();
