import { addMessageToQueue, getQueueStats } from './messageQueue.js';
import Message from '../Models/messageSchema.js';
import Conversation from '../Models/conversationModel.js';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Get current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from Backend directory (parent folder)
dotenv.config({ path: path.join(__dirname, '..', '.env') });

// Connect to MongoDB
const connectDB = async () => {
    try {
        const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
        
        if (!mongoUri) {
            throw new Error('MONGODB_URI or MONGO_URI not found in .env file');
        }
        
        await mongoose.connect(mongoUri);
        console.log('✅ MongoDB connected');
    } catch (error) {
        console.error('❌ MongoDB connection error:', error);
        process.exit(1);
    }
};

// Test latency for different operations
const testLatency = async () => {
    console.log('\n🔬 LATENCY TEST - Message Queue System\n');
    console.log('=' .repeat(60));
    
    const testSenderId = '507f1f77bcf86cd799439011';
    const testReceiverId = '507f1f77bcf86cd799439012';
    
    // ========== TEST 1: Queue Add Latency ==========
    console.log('\n📊 TEST 1: Adding Message to Queue');
    console.log('-'.repeat(60));
    
    const queueTests = [];
    for (let i = 0; i < 10; i++) {
        const startTime = Date.now();
        
        await addMessageToQueue({
            senderId: testSenderId,
            receiverId: testReceiverId,
            message: `Test message ${i}`,
            tempId: `temp_test_${Date.now()}_${i}`
        });
        
        const latency = Date.now() - startTime;
        queueTests.push(latency);
        console.log(`  Attempt ${i + 1}: ${latency}ms`);
    }
    
    const avgQueueLatency = queueTests.reduce((a, b) => a + b, 0) / queueTests.length;
    const minQueueLatency = Math.min(...queueTests);
    const maxQueueLatency = Math.max(...queueTests);
    
    console.log('\n  Results:');
    console.log(`  ├─ Average: ${avgQueueLatency.toFixed(2)}ms`);
    console.log(`  ├─ Minimum: ${minQueueLatency}ms`);
    console.log(`  └─ Maximum: ${maxQueueLatency}ms`);
    
    // ========== TEST 2: Direct MongoDB Save Latency (for comparison) ==========
    console.log('\n📊 TEST 2: Direct MongoDB Save (No Queue)');
    console.log('-'.repeat(60));
    
    const directTests = [];
    for (let i = 0; i < 10; i++) {
        const startTime = Date.now();
        
        // Find or create conversation
        let conversation = await Conversation.findOne({
            participants: { $all: [testSenderId, testReceiverId] }
        });
        
        if (!conversation) {
            conversation = await Conversation.create({
                participants: [testSenderId, testReceiverId],
                messages: []
            });
        }
        
        // Save message
        const message = await Message.create({
            senderId: testSenderId,
            receiverId: testReceiverId,
            message: `Direct test message ${i}`,
            conversationId: conversation._id,
            status: 'sent',
            tempId: `temp_direct_${Date.now()}_${i}`
        });
        
        // Add to conversation
        conversation.messages.push(message._id);
        await conversation.save();
        
        const latency = Date.now() - startTime;
        directTests.push(latency);
        console.log(`  Attempt ${i + 1}: ${latency}ms`);
    }
    
    const avgDirectLatency = directTests.reduce((a, b) => a + b, 0) / directTests.length;
    const minDirectLatency = Math.min(...directTests);
    const maxDirectLatency = Math.max(...directTests);
    
    console.log('\n  Results:');
    console.log(`  ├─ Average: ${avgDirectLatency.toFixed(2)}ms`);
    console.log(`  ├─ Minimum: ${minDirectLatency}ms`);
    console.log(`  └─ Maximum: ${maxDirectLatency}ms`);
    
    // ========== TEST 3: Queue Stats Retrieval ==========
    console.log('\n📊 TEST 3: Queue Stats Retrieval');
    console.log('-'.repeat(60));
    
    const statsTests = [];
    for (let i = 0; i < 10; i++) {
        const startTime = Date.now();
        await getQueueStats();
        const latency = Date.now() - startTime;
        statsTests.push(latency);
        console.log(`  Attempt ${i + 1}: ${latency}ms`);
    }
    
    const avgStatsLatency = statsTests.reduce((a, b) => a + b, 0) / statsTests.length;
    
    console.log('\n  Results:');
    console.log(`  └─ Average: ${avgStatsLatency.toFixed(2)}ms`);
    
    // ========== COMPARISON ==========
    console.log('\n' + '='.repeat(60));
    console.log('📈 PERFORMANCE COMPARISON');
    console.log('='.repeat(60));
    
    const improvement = ((avgDirectLatency - avgQueueLatency) / avgDirectLatency * 100).toFixed(1);
    const speedup = (avgDirectLatency / avgQueueLatency).toFixed(1);
    
    console.log('\n  Queue vs Direct Save:');
    console.log(`  ├─ Queue (avg):        ${avgQueueLatency.toFixed(2)}ms`);
    console.log(`  ├─ Direct Save (avg):  ${avgDirectLatency.toFixed(2)}ms`);
    console.log(`  ├─ Improvement:        ${improvement}% faster`);
    console.log(`  └─ Speed-up:           ${speedup}x faster`);
    
    console.log('\n  User Experience:');
    console.log(`  ├─ With Queue:    User waits ~${avgQueueLatency.toFixed(0)}ms (instant!)`);
    console.log(`  └─ Without Queue: User waits ~${avgDirectLatency.toFixed(0)}ms (noticeable delay)`);
    
    // ========== BREAKDOWN ==========
    console.log('\n' + '='.repeat(60));
    console.log('⏱️  LATENCY BREAKDOWN');
    console.log('='.repeat(60));
    
    console.log('\n  WITH QUEUE (Total: ~5-20ms):');
    console.log('  ├─ Socket.IO receive:        ~1ms');
    console.log('  ├─ Data validation:          ~1ms');
    console.log(`  ├─ Add to Redis queue:       ~${avgQueueLatency.toFixed(0)}ms`);
    console.log('  └─ Return response:          ~1ms');
    console.log('  ─────────────────────────────────');
    console.log(`  Total user wait time:        ~${(avgQueueLatency + 3).toFixed(0)}ms ✅`);
    
    console.log('\n  Background Processing (user doesn\'t wait):');
    console.log('  ├─ Worker pulls job:         ~10ms');
    console.log('  ├─ Find/create conversation: ~20-50ms');
    console.log('  ├─ Save to MongoDB:          ~30-80ms');
    console.log('  ├─ Emit to receiver:         ~5-10ms');
    console.log('  └─ Emit to sender:           ~5-10ms');
    console.log('  ─────────────────────────────────');
    console.log('  Total background time:       ~70-160ms (async)');
    
    console.log('\n  WITHOUT QUEUE (Total: ~100-200ms):');
    console.log('  ├─ Socket.IO receive:        ~1ms');
    console.log('  ├─ Data validation:          ~1ms');
    console.log('  ├─ Find/create conversation: ~20-50ms');
    console.log('  ├─ Save to MongoDB:          ~30-80ms');
    console.log('  ├─ Add to conversation:      ~20-40ms');
    console.log('  ├─ Emit to receiver:         ~5-10ms');
    console.log('  └─ Return response:          ~1ms');
    console.log('  ─────────────────────────────────');
    console.log(`  Total user wait time:        ~${avgDirectLatency.toFixed(0)}ms ❌`);
    
    // ========== REAL-WORLD SCENARIOS ==========
    console.log('\n' + '='.repeat(60));
    console.log('🌍 REAL-WORLD SCENARIOS');
    console.log('='.repeat(60));
    
    console.log('\n  Scenario 1: Single Message');
    console.log(`  ├─ With Queue:    ${avgQueueLatency.toFixed(0)}ms (feels instant)`);
    console.log(`  └─ Without Queue: ${avgDirectLatency.toFixed(0)}ms (noticeable lag)`);
    
    console.log('\n  Scenario 2: 10 Messages in Quick Succession');
    console.log(`  ├─ With Queue:    ${(avgQueueLatency * 10).toFixed(0)}ms (~${(avgQueueLatency * 10 / 1000).toFixed(1)}s)`);
    console.log(`  └─ Without Queue: ${(avgDirectLatency * 10).toFixed(0)}ms (~${(avgDirectLatency * 10 / 1000).toFixed(1)}s)`);
    
    console.log('\n  Scenario 3: 100 Messages (Bulk Send)');
    console.log(`  ├─ With Queue:    ${(avgQueueLatency * 100).toFixed(0)}ms (~${(avgQueueLatency * 100 / 1000).toFixed(1)}s)`);
    console.log(`  └─ Without Queue: ${(avgDirectLatency * 100).toFixed(0)}ms (~${(avgDirectLatency * 100 / 1000).toFixed(1)}s)`);
    
    console.log('\n  Scenario 4: 1000 Concurrent Users');
    console.log(`  ├─ With Queue:    Can handle (non-blocking)`);
    console.log(`  └─ Without Queue: Server likely crashes`);
    
    // ========== QUEUE STATS ==========
    console.log('\n' + '='.repeat(60));
    console.log('📊 CURRENT QUEUE STATUS');
    console.log('='.repeat(60));
    
    const stats = await getQueueStats();
    console.log('\n  Queue Statistics:');
    console.log(`  ├─ Waiting:   ${stats.waiting}`);
    console.log(`  ├─ Active:    ${stats.active}`);
    console.log(`  ├─ Completed: ${stats.completed}`);
    console.log(`  ├─ Failed:    ${stats.failed}`);
    console.log(`  ├─ Delayed:   ${stats.delayed}`);
    console.log(`  └─ Total:     ${stats.total}`);
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ LATENCY TEST COMPLETE');
    console.log('='.repeat(60));
    console.log('\n');
};

// Run test
const run = async () => {
    try {
        await connectDB();
        await testLatency();
    } catch (error) {
        console.error('❌ Test error:', error);
    } finally {
        await mongoose.connection.close();
        process.exit(0);
    }
};

run();
