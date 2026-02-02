import messageQueue from './messageQueue.js';
import { QUEUE_CONFIG } from './queueConfig.js';
import Message from '../Models/messageSchema.js';
import Conversation from '../Models/conversationModel.js';
import { getReceiverSocketId, io } from '../Socket/socket.js';
import latencyTracker from './latencyTracker.js';

/**
 * Process message from queue
 * @param {Object} job - Bull job object
 * @returns {Promise<Object>} Processed message
 */
const processMessage = async (job) => {
    const startTime = Date.now();
    const { senderId, receiverId, message, fileData, tempId } = job.data;

    try {
        console.log(`🔄 Processing message job ${job.id}...`);
        
        let mongoSaveStart, mongoSaveEnd, socketEmitStart;

        // Validate required fields
        if (!senderId || !receiverId) {
            throw new Error('senderId and receiverId are required');
        }

        if ((!message || !message.trim()) && !fileData) {
            throw new Error('Message or file data is required');
        }

        // ========== OPTIMIZATION: Run queries in parallel ==========
        // Check for duplicate and find conversation at the same time
        const [existingMessage, existingConversation] = await Promise.all([
            tempId ? Message.findOne({ tempId }) : Promise.resolve(null),
            Conversation.findOne({
                participants: { $all: [senderId, receiverId] },
            })
        ]);

        // Check if duplicate
        if (existingMessage) {
            console.log(`⚠️  Duplicate message detected: ${tempId}`);
            return {
                success: true,
                duplicate: true,
                message: existingMessage,
            };
        }

        // Create conversation if doesn't exist
        let conversation = existingConversation;
        if (!conversation) {
            conversation = await Conversation.create({
                participants: [senderId, receiverId],
                messages: [],
            });
            console.log(`📝 Created new conversation: ${conversation._id}`);
        }

        // Prepare message data
        const messageData = {
            senderId,
            receiverId,
            message: message || '',
            conversationId: conversation._id,
            status: 'sent',
            tempId: tempId || undefined,
        };

        // Add file data if present
        if (fileData) {
            messageData.fileUrl = fileData.fileUrl;
            messageData.fileName = fileData.fileName;
            messageData.fileType = fileData.fileType;
            messageData.fileSize = fileData.fileSize;
        }

        // Create message in database
        mongoSaveStart = Date.now();
        const newMessage = await Message.create(messageData);
        mongoSaveEnd = Date.now();
        const mongoLatency = mongoSaveEnd - mongoSaveStart;
        latencyTracker.record('mongoSave', mongoLatency);
        console.log(`💾 Message saved to database: ${newMessage._id} (${mongoLatency}ms)`);

        // Add message to conversation
        conversation.messages.push(newMessage._id);
        await conversation.save();

        // Emit to receiver via Socket.IO
        socketEmitStart = Date.now();
        const receiverSocketId = getReceiverSocketId(receiverId);
        if (receiverSocketId) {
            io.to(receiverSocketId).emit('newMessage', newMessage);
            const emitLatency = Date.now() - socketEmitStart;
            latencyTracker.record('socketEmit', emitLatency);
            console.log(`📤 Message emitted to receiver: ${receiverId} (${emitLatency}ms)`);

            // Auto-mark as delivered since receiver is online
            newMessage.status = 'delivered';
            newMessage.deliveredAt = new Date();
            await newMessage.save();

            // Notify sender about delivery
            const senderSocketId = getReceiverSocketId(senderId.toString());
            if (senderSocketId) {
                io.to(senderSocketId).emit('messageDelivered', {
                    messageId: newMessage._id,
                    tempId: tempId,
                    deliveredAt: newMessage.deliveredAt,
                });
                console.log(`📤 Delivery notification sent to sender: ${senderId}`);
            }
        } else {
            console.log(`⚠️  Receiver ${receiverId} is offline`);
        }

        // Notify sender about successful send
        const senderSocketId = getReceiverSocketId(senderId.toString());
        if (senderSocketId) {
            // Convert mongoose document to plain object and ensure all fields are included
            const messageObject = newMessage.toObject ? newMessage.toObject() : newMessage;
            const messageData = {
                tempId: tempId,
                messageId: newMessage._id,
                message: {
                    _id: messageObject._id,
                    senderId: messageObject.senderId,
                    receiverId: messageObject.receiverId,
                    message: messageObject.message || '', // Ensure message field exists
                    status: messageObject.status,
                    createdAt: messageObject.createdAt,
                    updatedAt: messageObject.updatedAt,
                    deliveredAt: messageObject.deliveredAt,
                    readAt: messageObject.readAt,
                    fileUrl: messageObject.fileUrl,
                    fileName: messageObject.fileName,
                    fileType: messageObject.fileType,
                    fileSize: messageObject.fileSize,
                    conversationId: messageObject.conversationId,
                    tempId: messageObject.tempId,
                },
            };
            console.log(`📤 Emitting messageSent to sender ${senderId}:`, JSON.stringify(messageData, null, 2));
            io.to(senderSocketId).emit('messageSent', messageData);
        } else {
            console.warn(`⚠️  Sender ${senderId} socket not found, cannot emit messageSent`);
        }

        const processingTime = Date.now() - startTime;
        latencyTracker.record('workerProcess', processingTime);
        
        // Calculate end-to-end latency (from queue to completion)
        const queuedAt = new Date(job.data.queuedAt).getTime();
        const endToEndLatency = Date.now() - queuedAt;
        latencyTracker.record('endToEnd', endToEndLatency);
        
        console.log(`✅ Message processed successfully in ${processingTime}ms (end-to-end: ${endToEndLatency}ms)`);

        return {
            success: true,
            message: newMessage,
            processingTime,
            endToEndLatency,
        };
    } catch (error) {
        console.error(`❌ Error processing message job ${job.id}:`, error);
        
        // Notify sender about failure
        const senderSocketId = getReceiverSocketId(senderId?.toString());
        if (senderSocketId) {
            io.to(senderSocketId).emit('messageFailed', {
                tempId: tempId,
                error: error.message,
            });
        }

        throw error; // Re-throw to trigger retry
    }
};

/**
 * Start the message worker
 */
export const startMessageWorker = () => {
    console.log('🚀 Starting message worker...');
    console.log(`⚙️  Concurrency: ${QUEUE_CONFIG.CONCURRENCY}`);
    console.log(`🔄 Retry attempts: ${QUEUE_CONFIG.RETRY_ATTEMPTS}`);

    // Process jobs from queue
    messageQueue.process(QUEUE_CONFIG.CONCURRENCY, processMessage);

    // Start periodic latency stats printing (every 5 minutes)
    latencyTracker.startPeriodicPrint(300000);

    // Worker event handlers
    messageQueue.on('completed', (job, result) => {
        console.log(`✅ Job ${job.id} completed:`, {
            messageId: result.message?._id,
            processingTime: result.processingTime,
            endToEndLatency: result.endToEndLatency,
        });
    });

    messageQueue.on('failed', (job, err) => {
        console.error(`❌ Job ${job.id} failed after ${job.attemptsMade} attempts:`, err.message);
        
        // If all retries exhausted, log to dead letter queue
        if (job.attemptsMade >= QUEUE_CONFIG.RETRY_ATTEMPTS) {
            console.error(`💀 Job ${job.id} moved to dead letter queue:`, {
                data: job.data,
                error: err.message,
            });
        }
    });

    messageQueue.on('stalled', (job) => {
        console.warn(`⚠️  Job ${job.id} stalled, will be retried`);
    });

    console.log('✅ Message worker started successfully');
    console.log('📊 Latency stats will be printed every 5 minutes');
};

/**
 * Stop the message worker
 */
export const stopMessageWorker = async () => {
    console.log('🛑 Stopping message worker...');
    latencyTracker.stopPeriodicPrint();
    latencyTracker.printStats();
    await messageQueue.close();
    console.log('✅ Message worker stopped');
};

// Graceful shutdown
process.on('SIGINT', async () => {
    await stopMessageWorker();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    await stopMessageWorker();
    process.exit(0);
});

export default {
    startMessageWorker,
    stopMessageWorker,
};
