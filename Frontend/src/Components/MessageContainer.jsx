import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../Context/authContext.jsx';
import axios from 'axios';
import { toast } from 'react-toastify';
import { FaPaperPlane, FaArrowLeft } from 'react-icons/fa';
import { useSocketContext } from '../Context/socketContext.jsx';
import notify from "../assets/sound.mp3"
import { useNavigate } from 'react-router-dom';

const MessageContainer = ({ selectedUser, onClose }) => {
  const { authUser } = useAuth();
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [sendingFile, setSendingFile] = useState(false);
  const [imageModal, setImageModal] = useState(null); // For image preview modal
  const messagesEndRef = useRef(null);
  const { socket, onlineUser } = useSocketContext();
  const audioRef = useRef(null);
  const navigate = useNavigate();

  // Check if selected user is online
  const isUserOnline = onlineUser.includes(selectedUser?._id);

  // Preload audio for faster playback
  useEffect(() => {
    audioRef.current = new Audio(notify);
    audioRef.current.load();
  }, []);

  // Socket listener for incoming messages
  useEffect(() => {
    if (!socket) return;
    
    const handleNewMessage = (incomingMessage) => {
      console.log("📨 New message received:", incomingMessage);
      
      // Only add message if it's for the current conversation
      if (incomingMessage.senderId === selectedUser?._id || incomingMessage.receiverId === selectedUser?._id) {
        console.log("✅ Message is for current conversation, adding to UI");
        
        setMessages((prevMessages) => [...prevMessages, incomingMessage]);
        
        // If we received a message from the other user, mark it as read
        if (incomingMessage.senderId === selectedUser?._id) {
          setTimeout(() => {
            socket.emit('markAsRead', {
              messageIds: [incomingMessage._id],
              readerId: authUser._id
            });
          }, 500);
        }
        
        // Play notification sound only if message is from other user
        if (incomingMessage.senderId === selectedUser?._id && audioRef.current) {
          audioRef.current.currentTime = 0; // Reset to start for instant playback
          audioRef.current.play().catch(err => console.log("Sound play failed:", err));
        }
      } else {
        console.log("⏭️ Message is for different conversation, ignoring");
      }
    };

    // Listen for message delivered status
    const handleMessageDelivered = (data) => {
      console.log("✅ Message delivered:", data.messageId);
      setMessages((prevMessages) =>
        prevMessages.map(msg =>
          msg._id === data.messageId
            ? { ...msg, status: 'delivered', deliveredAt: data.deliveredAt }
            : msg
        )
      );
    };

    // Listen for message read status
    const handleMessageRead = (data) => {
      console.log("👁️ Message read:", data.messageId);
      setMessages((prevMessages) =>
        prevMessages.map(msg =>
          msg._id === data.messageId
            ? { ...msg, status: 'read', readAt: data.readAt }
            : msg
        )
      );
    };

    // Listen for message sent confirmation (from queue)
    const handleMessageSent = (data) => {
      console.log("✅ Message sent from queue:", data);
      if (data.tempId && data.message) {
        setMessages((prevMessages) =>
          prevMessages.map(msg =>
            msg.tempId === data.tempId
              ? { ...data.message, isOptimistic: false }
              : msg
          )
        );
      }
    };

    // Listen for message failed (from queue)
    const handleMessageFailed = (data) => {
      console.error("❌ Message failed:", data);
      toast.error(`Failed to send message: ${data.error}`);
      // Remove optimistic message
      if (data.tempId) {
        setMessages((prevMessages) =>
          prevMessages.filter(msg => msg.tempId !== data.tempId)
        );
      }
    };
    
    socket.on("newMessage", handleNewMessage);
    socket.on("messageDelivered", handleMessageDelivered);
    socket.on("messageRead", handleMessageRead);
    socket.on("messageSent", handleMessageSent);
    socket.on("messageFailed", handleMessageFailed);
    
    return () => {
      socket.off("newMessage", handleNewMessage);
      socket.off("messageDelivered", handleMessageDelivered);
      socket.off("messageRead", handleMessageRead);
      socket.off("messageSent", handleMessageSent);
      socket.off("messageFailed", handleMessageFailed);
    };
  }, [socket, selectedUser]);

  // Mark all unread messages as read when opening chat
  useEffect(() => {
    if (socket && messages.length > 0 && selectedUser) {
      const unreadMessages = messages.filter(
        msg => msg.senderId === selectedUser._id && msg.status !== 'read'
      );
      
      if (unreadMessages.length > 0) {
        const messageIds = unreadMessages.map(msg => msg._id);
        socket.emit('markAsRead', {
          messageIds,
          readerId: authUser._id
        });
      }
    }
  }, [messages, selectedUser, socket, authUser]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Fetch messages when user is selected
  useEffect(() => {
    if (selectedUser?._id) {
      fetchMessages();
    } else {
      setMessages([]);
    }
  }, [selectedUser?._id]);

  const fetchMessages = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/api/message/${selectedUser._id}`);
      setMessages(response.data);
    } catch (error) {
      console.error("Error fetching messages:", error);
      toast.error(error?.response?.data?.message || 'Failed to load messages');
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if (!inputMessage.trim() && !selectedFile) return;

    setSendingFile(true);
    
    try {
      // Use HTTP for files (faster), WebSocket for text only
      if (selectedFile) {
        // HTTP upload for files
        const formData = new FormData();
        if (inputMessage.trim()) formData.append('message', inputMessage.trim());
        formData.append('file', selectedFile);
        
        const response = await axios.post(
          `/api/message/send/${selectedUser._id}`, 
          formData,
          { headers: { 'Content-Type': 'multipart/form-data' } }
        );
        
        setMessages((prevMessages) => [...prevMessages, response.data]);
        setInputMessage('');
        setSelectedFile(null);
        setFilePreview(null);
        setSendingFile(false);
      } else {
        // WebSocket for text messages (instant)
        if (!socket || !socket.connected) {
          toast.error('Not connected. Please refresh the page.');
          setSendingFile(false);
          return;
        }

        console.log("💬 Sending text message via WebSocket...");
        
        const timeout = setTimeout(() => {
          toast.error('Request timeout. Please try again.');
          setSendingFile(false);
        }, 10000);
        
        const tempId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        socket.emit('sendTextMessage', {
          senderId: authUser._id,
          receiverId: selectedUser._id,
          message: inputMessage.trim(),
          tempId: tempId
        }, (response) => {
          clearTimeout(timeout);
          
          if (response && response.success) {
            console.log("✅ Message queued successfully:", response);
            
            // Add optimistic message to UI
            if (response.queued) {
              const optimisticMessage = {
                _id: tempId,
                tempId: tempId,
                senderId: authUser._id,
                receiverId: selectedUser._id,
                message: inputMessage.trim(),
                status: 'sending',
                isOptimistic: true,
                createdAt: new Date().toISOString()
              };
              setMessages((prevMessages) => [...prevMessages, optimisticMessage]);
            } else if (response.message) {
              // Fallback: direct save (if queue is disabled)
              setMessages((prevMessages) => [...prevMessages, response.message]);
            }
            
            setInputMessage('');
          } else {
            console.error("❌ Failed to send message:", response?.error);
            toast.error(response?.error || 'Failed to send message');
          }
          setSendingFile(false);
        });
      }
    } catch (error) {
      console.error("Error sending message:", error);
      toast.error(error?.response?.data?.message || 'Failed to send message');
      setSendingFile(false);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size should be less than 10MB');
      return;
    }

    setSelectedFile(file);
    
    // Create preview for images
    if (file.type.startsWith('image/')) {
      setFilePreview(URL.createObjectURL(file));
    } else {
      setFilePreview(null);
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setFilePreview(null);
  };

  // Render read receipt ticks
  const renderReadReceipt = (message) => {
    if (message.senderId !== authUser._id) return null; // Only show for sent messages
    
    const status = message.status || 'sent';
    
    switch (status) {
      case 'sent':
        return <span className="text-gray-400 ml-1">✓</span>;
      case 'delivered':
        return <span className="text-gray-400 ml-1">✓✓</span>;
      case 'read':
        return <span className="text-blue-400 ml-1">✓✓</span>;
      default:
        return null;
    }
  };

  // No user selected state
  if (!selectedUser) {
    return (
      <div className="flex flex-col items-center justify-center w-full h-full bg-gradient-to-br from-gray-800/30 to-gray-900/30">
        <div className="text-center space-y-4">
          <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg">
            <span className="text-4xl text-white font-bold">
              {authUser?.fullname?.charAt(0).toUpperCase()}
            </span>
          </div>
          <h2 className="text-3xl font-bold text-white">
            Welcome, {authUser?.fullname}!
          </h2>
          <p className="text-gray-400 text-lg">Select a conversation to start messaging</p>
          {/* Socket Status Indicator */}
          <div className="mt-4">
            {socket?.connected ? (
              <span className="text-green-400 text-sm">🟢 Connected</span>
            ) : (
              <span className="text-red-400 text-sm">🔴 Disconnected</span>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full h-full bg-gradient-to-br from-gray-800/20 to-gray-900/20">
      {/* Header */}
      <div className="bg-gradient-to-r from-gray-800/80 to-gray-900/80 backdrop-blur-md px-6 py-4 border-b border-white/10 shadow-lg">
        <div className="flex items-center gap-4">
          {/* Back/Close Button */}
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg transition group"
            title="Close chat"
          >
            <FaArrowLeft className="text-gray-400 group-hover:text-white transition" />
          </button>
          
          <div className="relative">
            <img
              onClick={() => navigate(`/profile/${selectedUser?._id}`)}
              src={selectedUser.profilepic}
              alt={selectedUser.username}
              className="w-12 h-12 rounded-full object-cover border-2 border-blue-500 shadow-lg cursor-pointer hover:scale-110 hover:border-blue-400 transition-all duration-200"
            />
            {/* Online Status Indicator */}
            {isUserOnline && (
              <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-gray-900 rounded-full">
                <span className="absolute inset-0 bg-green-500 rounded-full animate-ping opacity-75"></span>
              </span>
            )}
          </div>
          
          <div className="flex-1">
            <p className="text-white font-bold text-lg">{selectedUser.fullname}</p>
            <p className={`text-sm ${isUserOnline ? 'text-green-400' : 'text-gray-400'}`}>
              {isUserOnline ? 'Online' : 'Offline'}
            </p>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="flex flex-col items-center gap-4">
              <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent"></div>
              <p className="text-gray-400">Loading messages...</p>
            </div>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center space-y-3">
              <div className="w-20 h-20 mx-auto rounded-full bg-white/5 flex items-center justify-center">
                <span className="text-4xl">💬</span>
              </div>
              <p className="text-gray-400 text-lg">No messages yet</p>
              <p className="text-gray-500 text-sm">Start the conversation!</p>
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg, index) => {
              const isMyMessage = msg.senderId === authUser._id;
              const showDate = index === 0 || 
                new Date(messages[index - 1].createdAt).toDateString() !== new Date(msg.createdAt).toDateString();
              
              return (
                <div key={msg._id}>
                  {showDate && (
                    <div className="flex justify-center my-4">
                      <span className="text-xs text-gray-500 bg-white/5 px-3 py-1 rounded-full">
                        {new Date(msg.createdAt).toLocaleDateString('en-US', { 
                          weekday: 'short', 
                          month: 'short', 
                          day: 'numeric' 
                        })}
                      </span>
                    </div>
                  )}
                  <div className={`flex ${isMyMessage ? 'justify-end' : 'justify-start'} mb-2 animate-fadeIn`}>
                    <div className={`flex flex-col ${isMyMessage ? 'items-end' : 'items-start'} min-w-[100px] max-w-[85%]`}>
                      {/* File Display - Outside the message bubble */}
                      {msg.fileUrl && (
                        <div className="mb-1">
                          {msg.fileType === 'image' && (
                            <img 
                              src={msg.fileUrl} 
                              alt={msg.fileName}
                              className="max-w-xs rounded-lg cursor-pointer hover:opacity-90 transition shadow-lg"
                              onClick={() => setImageModal(msg.fileUrl)}
                            />
                          )}
                          {msg.fileType === 'video' && (
                            <video 
                              src={msg.fileUrl} 
                              controls
                              className="max-w-xs rounded-lg shadow-lg"
                            />
                          )}
                          {msg.fileType === 'audio' && (
                            <audio 
                              src={msg.fileUrl} 
                              controls
                              className="max-w-xs"
                            />
                          )}
                          {msg.fileType === 'document' && (
                            <a 
                              href={msg.fileUrl} 
                              download={msg.fileName}
                              className={`flex items-center gap-2 p-3 rounded-lg hover:opacity-80 transition shadow-lg ${
                                isMyMessage
                                  ? 'bg-gradient-to-br from-blue-500 to-blue-600 text-white'
                                  : 'bg-white/10 backdrop-blur-sm text-white border border-white/20'
                              }`}
                            >
                              <span className="text-2xl">
                                {msg.fileName?.endsWith('.pdf') ? '📕' : '📄'}
                              </span>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{msg.fileName}</p>
                                <p className="text-xs opacity-70">{(msg.fileSize / 1024).toFixed(2)} KB</p>
                              </div>
                              <span className="text-sm">⬇️</span>
                            </a>
                          )}
                        </div>
                      )}
                      
                      {/* Text Message Bubble - Only show if there's text */}
                      {msg.message && (
                        <div
                          className={`px-3 py-2 rounded-lg shadow-lg relative ${
                            isMyMessage
                              ? 'bg-[#2F80ED] text-white rounded-br-sm'
                              : 'bg-[#2A2F32] text-white rounded-bl-sm'
                          }`}
                        >
                          <p className="break-words pr-16">{msg.message}</p>
                          <div className="absolute bottom-1 right-2 flex items-center gap-1">
                            <span className="text-[11px] opacity-70">
                              {new Date(msg.createdAt).toLocaleTimeString([], { 
                                hour: '2-digit', 
                                minute: '2-digit' 
                              })}
                            </span>
                            {isMyMessage && renderReadReceipt(msg)}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Input Area */}
      <div className="bg-gradient-to-r from-gray-800/80 to-gray-900/80 backdrop-blur-md border-t border-white/10 p-4 shadow-lg">
        {/* File Preview */}
        {selectedFile && (
          <div className="mb-3 p-3 bg-white/10 rounded-lg flex items-center gap-3">
            {filePreview ? (
              <img src={filePreview} alt="Preview" className="w-16 h-16 rounded object-cover" />
            ) : (
              <div className="w-16 h-16 rounded bg-white/20 flex items-center justify-center">
                <span className="text-2xl">📎</span>
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium truncate">{selectedFile.name}</p>
              <p className="text-gray-400 text-xs">{(selectedFile.size / 1024).toFixed(2)} KB</p>
            </div>
            <button
              onClick={handleRemoveFile}
              className="p-2 hover:bg-red-500/20 rounded-full transition text-red-400"
            >
              ✕
            </button>
          </div>
        )}
        
        <form onSubmit={handleSendMessage} className="flex gap-3">
          {/* File Attach Button */}
          <label className="p-3 bg-white/10 hover:bg-white/20 rounded-full transition cursor-pointer flex items-center justify-center">
            <input
              type="file"
              onChange={handleFileSelect}
              className="hidden"
              accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip"
            />
            <span className="text-xl">📎</span>
          </label>
          
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder={selectedFile ? "Add a caption (optional)..." : "Type a message..."}
            className="flex-1 px-5 py-3 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/50 transition-all duration-200"
          />
          <button
            type="submit"
            disabled={(!inputMessage.trim() && !selectedFile) || sendingFile}
            className="px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-full hover:from-blue-600 hover:to-blue-700 transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-semibold transform hover:scale-105 active:scale-95"
          >
            {sendingFile ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Sending...
              </>
            ) : (
              <>
                <FaPaperPlane />
                Send
              </>
            )}
          </button>
        </form>
      </div>

      {/* Image Modal */}
      {imageModal && (
        <div 
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
          onClick={() => setImageModal(null)}
        >
          <button
            onClick={() => setImageModal(null)}
            className="absolute top-4 right-4 text-white text-3xl hover:text-gray-300 transition"
          >
            ✕
          </button>
          <img 
            src={imageModal} 
            alt="Full size" 
            className="max-w-full max-h-full object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
          <a
            href={imageModal}
            download
            className="absolute bottom-4 right-4 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition"
            onClick={(e) => e.stopPropagation()}
          >
            Download
          </a>
        </div>
      )}
    </div>
  );
};

export default MessageContainer;
