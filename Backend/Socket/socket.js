import { Server } from "socket.io";
import http from "http";
import express from "express";
import Message from "../Models/messageSchema.js";
import Conversation from "../Models/conversationModel.js";
import { addMessageToQueue } from "../Queue/messageQueue.js";

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: ["http://localhost:5173"],
    methods: ["GET", "POST"],
  },
});

const userSocketMap = {};

export const getReceiverSocketId = (receiverId) => {
  return userSocketMap[receiverId];
};

io.on("connection", async (socket) => {
  const userId = socket.handshake.query.userId;

  if (userId && userId !== 'undefined' && userId !== 'null') {
    userSocketMap[userId] = socket.id;
    
    // Check for undelivered messages when user comes online
    try {
      const undeliveredMessages = await Message.find({
        receiverId: userId,
        status: 'sent'
      });
      
      if (undeliveredMessages.length > 0) {
        const messageIds = undeliveredMessages.map(msg => msg._id);
        await Message.updateMany(
          { _id: { $in: messageIds } },
          { 
            status: 'delivered',
            deliveredAt: new Date()
          }
        );
        
        // Notify each sender about delivery
        for (const msg of undeliveredMessages) {
          const senderSocketId = getReceiverSocketId(msg.senderId.toString());
          if (senderSocketId) {
            io.to(senderSocketId).emit("messageDelivered", {
              messageId: msg._id,
              deliveredAt: new Date()
            });
          }
        }
      }
    } catch (error) {
      console.error("Error checking undelivered messages:", error);
    }
  }

  io.emit("getOnlineUsers", Object.keys(userSocketMap));

  // Handle text-only messages via WebSocket (with Queue)
  socket.on("sendTextMessage", async (data, callback) => {
    try {
      const { senderId, receiverId, message, tempId } = data;

      if (!callback || typeof callback !== 'function') {
        return;
      }

      if (!message || !message.trim()) {
        callback({ success: false, error: "Message is required" });
        return;
      }

      // Add message to Redis queue instead of direct save
      const queueResult = await addMessageToQueue({
        senderId,
        receiverId,
        message: message.trim(),
        tempId: tempId || `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      });

      // Return immediate acknowledgment
      callback({ 
        success: true, 
        queued: true,
        jobId: queueResult.jobId,
        tempId: tempId,
        message: "Message queued for processing"
      });
      
    } catch (error) {
      console.error("Error in sendTextMessage:", error);
      if (callback && typeof callback === 'function') {
        callback({ success: false, error: error.message });
      }
    }
  });

  // Handle marking messages as delivered when chat is opened
  socket.on("markAsDelivered", async (data) => {
    try {
      const { senderId, receiverId } = data;
      
      const undeliveredMessages = await Message.find({
        senderId: senderId,
        receiverId: receiverId,
        status: 'sent'
      });
      
      if (undeliveredMessages.length > 0) {
        const messageIds = undeliveredMessages.map(msg => msg._id);
        
        await Message.updateMany(
          { _id: { $in: messageIds } },
          { 
            status: 'delivered',
            deliveredAt: new Date()
          }
        );
        
        // Notify sender about delivery
        const senderSocketId = getReceiverSocketId(senderId);
        if (senderSocketId) {
          undeliveredMessages.forEach(msg => {
            io.to(senderSocketId).emit("messageDelivered", {
              messageId: msg._id,
              deliveredAt: new Date()
            });
          });
        }
      }
    } catch (error) {
      console.error("Error marking messages as delivered:", error);
    }
  });

  // Handle message read event
  socket.on("markAsRead", async (data) => {
    try {
      const { messageIds, readerId } = data;
      
      // First, find messages that are NOT already read
      const messagesToUpdate = await Message.find({
        _id: { $in: messageIds },
        receiverId: readerId,
        status: { $ne: 'read' }
      });
      
      // Only proceed if there are messages to update
      if (messagesToUpdate.length === 0) {
        return; // All messages already read, nothing to do
      }
      
      const idsToUpdate = messagesToUpdate.map(msg => msg._id);
      
      // Update only the messages that need updating
      await Message.updateMany(
        { _id: { $in: idsToUpdate } },
        { 
          status: 'read',
          readAt: new Date()
        }
      );
      
      // Notify sender about read status ONLY for updated messages
      messagesToUpdate.forEach(msg => {
        const senderSocketId = getReceiverSocketId(msg.senderId.toString());
        if (senderSocketId) {
          io.to(senderSocketId).emit("messageRead", {
            messageId: msg._id,
            readAt: new Date()
          });
        }
      });
    } catch (error) {
      console.error("Error marking messages as read:", error);
    }
  });

  socket.on("disconnect", () => {
    if (userId) {
      delete userSocketMap[userId];
    }
    io.emit("getOnlineUsers", Object.keys(userSocketMap));
  });
});

export { app, io, server };
