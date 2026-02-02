import io from 'socket.io-client';
import { config } from '../../config/env';
import { SOCKET_EVENTS } from '../../utils/constants';
import tokenService from '../storage/tokenService';

class SocketService {
  constructor() {
    this.socket = null;
    this.listeners = {};
    this.isConnected = false;
    this.onlineUsersCallbacks = [];
    this.currentOnlineUsers = [];
  }

  async connect(userId) {
    if (this.isConnected && this.socket) {
      return;
    }

    try {
      const token = await tokenService.getToken();
      
      this.socket = io(config.SOCKET_URL, {
        auth: {
          token,
        },
        query: {
          userId: userId,
        },
        transports: ['websocket'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 5,
      });

      this.socket.on(SOCKET_EVENTS.CONNECT, () => {
        this.isConnected = true;
      });

      this.socket.on(SOCKET_EVENTS.DISCONNECT, () => {
        this.isConnected = false;
      });

      this.socket.on('error', (error) => {
        console.error('Socket error:', error);
      });

      // Listen for online users
      this.socket.on('getOnlineUsers', (onlineUserIds) => {
        this.currentOnlineUsers = onlineUserIds;
        this.onlineUsersCallbacks.forEach(callback => {
          if (callback) callback(onlineUserIds);
        });
      });
    } catch (error) {
      console.error('Socket connection error:', error);
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  emit(event, data) {
    if (this.socket && this.isConnected) {
      this.socket.emit(event, data);
    }
  }

  on(event, callback) {
    if (this.socket) {
      if (this.listeners[event]) {
        this.socket.off(event, this.listeners[event]);
      }
      this.socket.on(event, callback);
      this.listeners[event] = callback;
    }
  }

  off(event) {
    if (this.socket && this.listeners[event]) {
      this.socket.off(event, this.listeners[event]);
      delete this.listeners[event];
    }
  }

  sendMessage(messageData, callback) {
    if (this.socket && this.isConnected) {
      this.socket.emit('sendTextMessage', messageData, callback);
    } else {
      if (callback) callback({ success: false, error: 'Socket not connected' });
    }
  }

  onReceiveMessage(callback) {
    this.on('newMessage', callback);
  }

  onMessageDelivered(callback) {
    this.on('messageDelivered', callback);
  }

  onMessageRead(callback) {
    this.on('messageRead', callback);
  }

  onMessageSent(callback) {
    this.on('messageSent', callback);
  }

  onMessageFailed(callback) {
    this.on('messageFailed', callback);
  }

  onMessageDeleted(callback) {
    this.on('messageDeleted', callback);
  }

  markMessagesAsRead(messageIds, readerId) {
    if (this.socket && this.isConnected) {
      this.socket.emit('markAsRead', { messageIds, readerId });
    }
  }

  markMessagesAsDelivered(senderId, receiverId) {
    if (this.socket && this.isConnected) {
      this.socket.emit('markAsDelivered', { senderId, receiverId });
    }
  }

  onOnlineUsers(callback) {
    if (!this.onlineUsersCallbacks.includes(callback)) {
      this.onlineUsersCallbacks.push(callback);
    }
    
    return () => {
      const index = this.onlineUsersCallbacks.indexOf(callback);
      if (index > -1) {
        this.onlineUsersCallbacks.splice(index, 1);
      }
    };
  }

  getCurrentOnlineUsers() {
    return this.currentOnlineUsers || [];
  }

  sendTyping(conversationId) {
    this.emit(SOCKET_EVENTS.TYPING, { conversationId });
  }

  sendStopTyping(conversationId) {
    this.emit(SOCKET_EVENTS.STOP_TYPING, { conversationId });
  }

  onTyping(callback) {
    this.on(SOCKET_EVENTS.TYPING, callback);
  }

  onStopTyping(callback) {
    this.on(SOCKET_EVENTS.STOP_TYPING, callback);
  }

  markMessageAsRead(messageId) {
    this.emit(SOCKET_EVENTS.MESSAGE_READ, { messageId });
  }
}

export default new SocketService();
