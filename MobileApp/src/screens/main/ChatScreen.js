import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  StatusBar,
  Alert,
  Modal,
  Dimensions,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Video } from 'expo-av';
import { useAuth } from '../../hooks/useAuth';
import { messageApi } from '../../services/api/messageApi';
import socketService from '../../services/socket/socketService';
import notificationSound from '../../services/sound/notificationSound';
import { colors } from '../../styles/colors';
import { typography } from '../../styles/typography';
import { spacing } from '../../styles/spacing';
import { messageCache } from '../../utils/cache';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Custom Chat Header Component
const ChatHeader = ({ user, navigation, onlineUsers }) => {
  const isOnline = onlineUsers.includes(user._id);

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <View style={styles.headerContainer}>
        <View style={styles.headerContent}>
        {/* Back Button */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>

        {/* User Info */}
        <TouchableOpacity 
          style={styles.userInfo}
          onPress={() => {
            // Navigate to user profile
            navigation.navigate('UserProfile', { userId: user._id });
          }}
        >
          <View style={styles.avatarContainer}>
            {user.profilepic ? (
              <Image
                source={{ uri: user.profilepic }}
                style={styles.avatar}
              />
            ) : (
              <View style={[styles.avatar, styles.avatarPlaceholder]}>
                <Text style={styles.avatarText}>
                  {(user.fullname || user.username)?.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
            {/* Online Status Indicator */}
            <View style={[
              styles.onlineIndicator,
              isOnline ? styles.online : styles.offline
            ]} />
          </View>

          <View style={styles.userDetails}>
            <Text style={styles.userName} numberOfLines={1}>
              {user.fullname || user.username}
            </Text>
            <Text style={styles.userStatus}>
              {isOnline ? 'Online' : 'Offline'}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Action Buttons */}
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => {
              Alert.alert(
                'Not Implemented',
                'Voice calling feature is not implemented yet. This feature will be available in a future update.',
                [{ text: 'OK' }]
              );
            }}
          >
            <Ionicons name="call-outline" size={22} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => {
              Alert.alert(
                'Not Implemented',
                'Video calling feature is not implemented yet. This feature will be available in a future update.',
                [{ text: 'OK' }]
              );
            }}
          >
            <Ionicons name="videocam-outline" size={22} color={colors.text} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
    </>
  );
};

// Selection Mode Header
const SelectionHeader = ({ selectedCount, onCancel, onDelete }) => {
  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />
      <View style={[styles.headerContainer, { backgroundColor: colors.primary }]}>
        <View style={styles.headerContent}>
          <TouchableOpacity style={styles.backButton} onPress={onCancel}>
            <Ionicons name="close" size={24} color={colors.white} />
          </TouchableOpacity>
          
          <Text style={[styles.userName, { color: colors.white, flex: 1 }]}>
            {selectedCount} selected
          </Text>
          
          <TouchableOpacity style={styles.headerButton} onPress={onDelete}>
            <Ionicons name="trash-outline" size={22} color={colors.white} />
          </TouchableOpacity>
        </View>
      </View>
    </>
  );
};

const ChatScreen = ({ route, navigation }) => {
  const { user } = route.params; // User we're chatting with
  const { user: authUser } = useAuth(); // Current logged-in user
  const [text, setText] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [mediaViewerVisible, setMediaViewerVisible] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [selectedMessages, setSelectedMessages] = useState([]);
  const [selectionMode, setSelectionMode] = useState(false);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  
  // Refs - must be declared at top
  const flatListRef = useRef(null);
  const videoRef = useRef(null);
  const userScrolledUp = useRef(false);
  const lastMessageCount = useRef(0);
  const markedAsReadRef = useRef(new Set());
  const previousMessagesRef = useRef([]);

  // Debug: Log when onlineUsers changes
  useEffect(() => {
    console.log('🔍 ChatScreen - onlineUsers updated:', onlineUsers);
    console.log('🔍 ChatScreen - Checking user:', user._id);
    console.log('🔍 ChatScreen - Is online?', onlineUsers.includes(user._id));
  }, [onlineUsers, user._id]);

  // Auto-scroll to bottom ONLY on initial load or new message (not when user scrolls)
  useEffect(() => {
    const currentCount = messages.length;
    const isNewMessage = currentCount > lastMessageCount.current;
    const isInitialLoad = lastMessageCount.current === 0 && currentCount > 0;
    
    // With inverted FlatList, we don't need to scroll - it starts at bottom automatically
    // Only track message count for other logic
    lastMessageCount.current = currentCount;
  }, [messages.length, loading]);
  
  // Additional scroll attempts ONLY on initial load
  useEffect(() => {
    // With inverted FlatList, no need for scroll attempts - it starts at bottom automatically
  }, [loading]);

  // Load messages ONLY when user changes (opening a new chat)
  useEffect(() => {
    if (user) {
      console.log('📨 Loading messages for:', user.username);
      loadMessages();
      notificationSound.initialize();
    }
  }, [user._id]); // Only user._id, not the whole user object!

  // Update header separately (doesn't reload messages)
  useEffect(() => {
    if (user) {
      // Set custom header
      navigation.setOptions({
        headerShown: true,
        header: () => selectionMode ? (
          <SelectionHeader 
            selectedCount={selectedMessages.length}
            onCancel={() => {
              setSelectionMode(false);
              setSelectedMessages([]);
            }}
            onDelete={handleDeleteSelected}
          />
        ) : (
          <ChatHeader user={user} navigation={navigation} onlineUsers={onlineUsers} />
        ),
      });
    }
  }, [user, onlineUsers, selectionMode, selectedMessages]);

  useEffect(() => {
    // Listen for incoming messages
    const handleNewMessage = (newMessage) => {
      console.log('📨 Received new message:', newMessage);
      
      // Invalidate cache for this conversation
      const cacheKey = `messages_${user._id}`;
      messageCache.invalidate(cacheKey);
      
      // Only add message if it's part of this conversation
      if (
        (newMessage.senderId === user._id && newMessage.receiverId === authUser._id) ||
        (newMessage.senderId === authUser._id && newMessage.receiverId === user._id)
      ) {
        setMessages((prev) => {
          // Check if message already exists (by real _id or as optimistic message)
          const existsById = prev.some(msg => msg._id === newMessage._id);
          
          // If sender receives their own message back, replace optimistic version
          if (newMessage.senderId === authUser._id) {
            const hasOptimistic = prev.some(msg => msg.isOptimistic && msg.message === newMessage.message);
            if (hasOptimistic) {
              // Replace optimistic message with real one
              return prev.map(msg => 
                msg.isOptimistic && msg.message === newMessage.message
                  ? { ...newMessage, isOptimistic: false }
                  : msg
              );
            }
          }
          
          // Don't add if already exists
          if (existsById) return prev;
          
          return [...prev, newMessage];
        });
        
        // If we received a message from the other user, mark it as read
        if (newMessage.senderId === user._id) {
          // Play receive sound
          notificationSound.playReceiveSound();
          
          setTimeout(() => {
            socketService.markMessagesAsRead([newMessage._id], authUser._id);
          }, 500); // Small delay to simulate reading
        }
        
        // No need to scroll - inverted list automatically shows newest at bottom
      }
    };

    // Listen for message delivered status
    const handleMessageDelivered = (data) => {
      console.log('✅ Message delivered event received:', data.messageId);
      setMessages((prev) => {
        const updated = prev.map(msg => {
          if (msg._id?.toString() === data.messageId?.toString()) {
            console.log('✅ Updating message to delivered status:', msg._id);
            return { ...msg, status: 'delivered', deliveredAt: data.deliveredAt };
          }
          return msg;
        });
        return updated;
      });
    };

    // Listen for message sent confirmation (from queue)
    const handleMessageSent = (data) => {
      console.log('✅ Message sent from queue:', JSON.stringify(data, null, 2));
      if (data.tempId && data.message) {
        console.log('✅ Received message object:', JSON.stringify(data.message, null, 2));
        setMessages((prev) => {
          const updated = prev.map(msg => {
            // Replace optimistic message with real message
            if (msg.tempId === data.tempId || msg._id === data.tempId) {
              console.log('✅ Replacing optimistic message with real message');
              console.log('✅ Old message:', JSON.stringify(msg, null, 2));
              console.log('✅ New message:', JSON.stringify(data.message, null, 2));
              return {
                ...data.message,
                isOptimistic: false
              };
            }
            return msg;
          });
          console.log('✅ Messages after replacement:', updated.length);
          return updated;
        });
      } else {
        console.warn('⚠️  messageSent event missing tempId or message:', data);
      }
    };

    // Listen for message read status
    const handleMessageRead = (data) => {
      console.log('👁️ Message read event received:', data.messageId);
      setMessages((prev) => {
        const updated = prev.map(msg => {
          if (msg._id?.toString() === data.messageId?.toString()) {
            console.log('✅ Updating message to read status:', msg._id);
            return { ...msg, status: 'read', readAt: data.readAt };
          }
          return msg;
        });
        return updated;
      });
    };

    // Listen for message deletion
    const handleMessageDeleted = (data) => {
      console.log('🗑️ Message deleted:', data.messageId);
      setMessages((prev) => prev.filter(msg => msg._id !== data.messageId));
    };

    // Listen for online users
    const handleOnlineUsers = (userIds) => {
      console.log('👥 ChatScreen - Online users updated:', userIds);
      setOnlineUsers(userIds);
    };

    // Initialize with current online users immediately
    const currentOnlineUsers = socketService.getCurrentOnlineUsers();
    console.log('👥 ChatScreen - Initial online users:', currentOnlineUsers);
    setOnlineUsers(currentOnlineUsers);

    console.log('🔌 Setting up socket listeners for chat');
    socketService.onReceiveMessage(handleNewMessage);
    socketService.onMessageDelivered(handleMessageDelivered);
    socketService.onMessageSent(handleMessageSent);
    socketService.onMessageRead(handleMessageRead);
    socketService.on('messageDeleted', handleMessageDeleted);
    const cleanupOnlineUsers = socketService.onOnlineUsers(handleOnlineUsers);
    console.log('✅ Socket listeners registered');

    return () => {
      console.log('🔌 Cleaning up socket listeners');
      socketService.off('newMessage');
      socketService.off('messageDelivered');
      socketService.off('messageSent');
      socketService.off('messageRead');
      socketService.off('messageDeleted');
      cleanupOnlineUsers(); // Remove this specific callback
      
      // Clear refs when leaving chat
      markedAsReadRef.current.clear();
      previousMessagesRef.current = [];
    };
  }, [user, authUser]);

  // Mark messages as read - ONLY when new messages arrive, not on status updates
  useEffect(() => {
    if (messages.length > 0) {
      // Find truly NEW messages (not just status updates)
      const newMessages = messages.filter(msg => {
        const wasNotInPrevious = !previousMessagesRef.current.some(prev => prev._id === msg._id);
        return wasNotInPrevious;
      });
      
      // Only process unread messages from the other user that are NEW
      const unreadNewMessages = newMessages.filter(
        msg => msg.senderId === user._id && 
              msg.status !== 'read' && 
              !markedAsReadRef.current.has(msg._id)
      );
      
      if (unreadNewMessages.length > 0) {
        const messageIds = unreadNewMessages.map(msg => msg._id);
        
        console.log('📬 Marking new unread messages as read:', messageIds.length);
        
        // Add to marked set to prevent re-marking
        messageIds.forEach(id => markedAsReadRef.current.add(id));
        
        socketService.markMessagesAsRead(messageIds, authUser._id);
      }
      
      // Update previous messages reference
      previousMessagesRef.current = messages;
    }
  }, [messages.length, user._id, authUser._id]); // Only length, not full array

  const loadMessages = async () => {
    try {
      // Check cache first for instant display
      const cacheKey = `messages_${user._id}`;
      const cached = messageCache.get(cacheKey);
      if (cached) {
        console.log('✅ Using cached messages for instant display:', user.username);
        setMessages(cached);
        setLoading(false);
        
        // Mark undelivered messages as delivered
        const undeliveredMessages = cached.filter(
          msg => msg.senderId === user._id && msg.status === 'sent'
        );
        if (undeliveredMessages.length > 0) {
          console.log(`📬 Marking ${undeliveredMessages.length} cached messages as delivered`);
          socketService.markMessagesAsDelivered(user._id, authUser._id);
        }
        
        // Don't return - continue to fetch fresh data in background
      } else {
        setLoading(true);
      }

      // Always fetch fresh data (even if cache exists)
      console.log('📨 Fetching fresh messages for:', user.username);
      const response = await messageApi.getMessages(user._id);
      console.log('✅ Fresh messages loaded:', response.length);
      
      // Update cache with fresh data
      messageCache.set(cacheKey, response || []);
      setMessages(response || []);
      
      // Mark any undelivered messages as delivered when chat is opened
      if (response && response.length > 0) {
        const undeliveredMessages = response.filter(
          msg => msg.senderId === user._id && msg.status === 'sent'
        );
        
        if (undeliveredMessages.length > 0) {
          console.log(`📬 Found ${undeliveredMessages.length} undelivered messages, marking as delivered`);
          socketService.markMessagesAsDelivered(user._id, authUser._id);
        }
      }
    } catch (error) {
      console.error('❌ Error loading messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    if (!text.trim() && !selectedFile) return;

    const messageText = text.trim();
    
    // Validate message text before proceeding
    if (!messageText && !selectedFile) {
      console.warn('⚠️  No message text or file to send');
      return;
    }

    setText('');

    try {
      setSending(true);
      
      // If there's a file, send via HTTP (files need multipart/form-data)
      if (selectedFile) {
        console.log('📤 Sending file via HTTP', selectedFile);
        
        // Create optimistic message for immediate display
        const optimisticFileMessage = {
          _id: `temp-${Date.now()}`,
          senderId: authUser._id,
          receiverId: user._id,
          message: messageText || '', // Ensure message is never undefined
          fileUrl: selectedFile.uri, // Use local URI for preview
          fileName: selectedFile.name,
          fileType: selectedFile.type,
          createdAt: new Date().toISOString(),
          isOptimistic: true,
          isUploading: true,
        };

        setMessages((prev) => [...prev, optimisticFileMessage]);
        
        // Clear file preview immediately after adding to chat
        setSelectedFile(null);
        setFilePreview(null);
        
        // No need to scroll - inverted list automatically shows newest at bottom
        
        const formData = new FormData();
        if (messageText) formData.append('message', messageText);
        
        // Determine proper MIME type
        let mimeType = selectedFile.mimeType || 'application/octet-stream';
        
        // If mimeType not available, infer from file type
        if (!selectedFile.mimeType) {
          if (selectedFile.type === 'image') {
            mimeType = 'image/jpeg';
          } else if (selectedFile.type === 'video') {
            mimeType = 'video/mp4';
          } else if (selectedFile.type === 'audio') {
            mimeType = 'audio/mpeg';
          } else if (selectedFile.type === 'pdf') {
            mimeType = 'application/pdf';
          }
        }
        
        // Append file
        formData.append('file', {
          uri: selectedFile.uri,
          type: mimeType,
          name: selectedFile.name,
        });

        try {
          const response = await messageApi.sendMessageWithFile(user._id, formData);
          
          // Replace optimistic message with real one
          setMessages((prev) => 
            prev.map(msg => 
              msg._id === optimisticFileMessage._id 
                ? { ...response, isOptimistic: false, isUploading: false }
                : msg
            )
          );
          
          // Play send sound
          notificationSound.playSendSound();
          
          // No need to scroll - inverted list automatically shows newest at bottom
        } catch (error) {
          console.error('❌ File upload failed:', error);
          // Remove optimistic message on failure
          setMessages((prev) => prev.filter(msg => msg._id !== optimisticFileMessage._id));
          Alert.alert('Error', 'Failed to send file');
          setText(messageText);
          // Restore file selection on failure
          setSelectedFile(selectedFile);
          setFilePreview(selectedFile.uri);
        }
        
        setSending(false);
        return;
      }

      // Text-only message via Socket.IO (faster)
      // Create optimistic message for immediate display
      const tempId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      console.log('📝 Creating optimistic message with text:', messageText);
      console.log('📝 TempId:', tempId);
      
      const optimisticMessage = {
        _id: tempId,
        tempId: tempId,
        senderId: authUser._id,
        receiverId: user._id,
        message: messageText, // This should have the actual text
        createdAt: new Date().toISOString(),
        isOptimistic: true,
        status: 'sending',
      };

      console.log('📝 Optimistic message created:', JSON.stringify(optimisticMessage, null, 2));

      setMessages((prev) => [...prev, optimisticMessage]);
      
      // No need to scroll - inverted list automatically shows newest at bottom

      console.log('📤 Sending message via socket:', messageText);
      
      // Play send sound
      notificationSound.playSendSound();
      
      socketService.sendMessage(
        {
          senderId: authUser._id,
          receiverId: user._id,
          message: messageText,
          tempId: tempId,
        },
        (response) => {
          if (response.success) {
            console.log('✅ Message queued successfully via socket');
            console.log('✅ Response:', JSON.stringify(response, null, 2));
            // Don't update here - wait for messageSent event
            // The optimistic message will be replaced by the real message
            // when the messageSent event is received from the queue worker
          } else {
            console.error('❌ Socket send failed:', response.error);
            setMessages((prev) => prev.filter(msg => msg.tempId !== tempId));
            sendViaHttp(messageText);
          }
        }
      );
    } catch (error) {
      console.error('❌ Error sending message:', error);
      Alert.alert('Error', 'Failed to send message');
      setText(messageText);
    } finally {
      setSending(false);
    }
  };

  const sendViaHttp = async (messageText) => {
    try {
      console.log('📤 Fallback: Sending via HTTP');
      const response = await messageApi.sendMessage(user._id, messageText);
      setMessages((prev) => [...prev, response]);
      // No need to scroll - inverted list automatically shows newest at bottom
    } catch (error) {
      console.error('❌ HTTP send also failed:', error);
      setText(messageText);
    }
  };

  const formatTime = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '';
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '';
    
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  // File handling functions
  const pickImage = async () => {
    try {
      const { status} = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please grant camera roll permissions');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        allowsEditing: false,
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        setSelectedFile({
          uri: asset.uri,
          type: asset.type === 'video' ? 'video' : 'image',
          name: asset.fileName || `${asset.type}_${Date.now()}.${asset.type === 'video' ? 'mp4' : 'jpg'}`,
        });
        setFilePreview(asset.uri);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        if (asset.size > 10 * 1024 * 1024) {
          Alert.alert('File too large', 'Please select a file smaller than 10MB');
          return;
        }
        
        // Determine file type based on mimeType
        let fileType = 'document';
        if (asset.mimeType) {
          if (asset.mimeType.startsWith('audio/')) {
            fileType = 'audio';
          } else if (asset.mimeType === 'application/pdf') {
            fileType = 'pdf';
          } else if (asset.mimeType.startsWith('video/')) {
            fileType = 'video';
          } else if (asset.mimeType.startsWith('image/')) {
            fileType = 'image';
          }
        }
        
        setSelectedFile({
          uri: asset.uri,
          type: fileType,
          name: asset.name,
          size: asset.size,
          mimeType: asset.mimeType,
        });
        setFilePreview(null);
      }
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert('Error', 'Failed to pick document');
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    setFilePreview(null);
  };

  const showAttachmentOptions = () => {
    Alert.alert(
      'Send Attachment',
      'Choose an option',
      [
        { text: 'Photo & Video', onPress: pickImage },
        { text: 'Document', onPress: pickDocument },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  // Media viewer functions
  const openMediaViewer = (media) => {
    setSelectedMedia(media);
    setMediaViewerVisible(true);
  };

  const closeMediaViewer = () => {
    setMediaViewerVisible(false);
    if (videoRef.current) {
      videoRef.current.pauseAsync();
    }
    setTimeout(() => setSelectedMedia(null), 300);
  };

  const handleDownload = async () => {
    if (!selectedMedia?.fileUrl) return;
    
    try {
      const supported = await Linking.canOpenURL(selectedMedia.fileUrl);
      if (supported) {
        await Linking.openURL(selectedMedia.fileUrl);
      } else {
        Alert.alert('Error', 'Cannot open this file');
      }
    } catch (error) {
      console.error('Error opening file:', error);
      Alert.alert('Error', 'Failed to open file');
    }
  };

  const handleShare = () => {
    Alert.alert('Share', 'Share functionality coming soon!');
  };

  // Handle scroll to detect if user is at bottom
  const handleScroll = (event) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const isAtBottom = contentOffset.y >= contentSize.height - layoutMeasurement.height - 50;
    
    // Track if user has scrolled up
    userScrolledUp.current = !isAtBottom;
    
    // Show button when scrolled up, hide when at bottom
    setShowScrollToBottom(!isAtBottom);
  };

  // Scroll to bottom function (for inverted list, this scrolls to index 0)
  const scrollToBottom = () => {
    if (messages.length > 0) {
      flatListRef.current?.scrollToIndex({ index: 0, animated: true });
    }
    userScrolledUp.current = false;
    setShowScrollToBottom(false);
  };

  const showMediaOptions = () => {
    Alert.alert(
      'Media Options',
      'Choose an action',
      [
        { 
          text: 'Download', 
          onPress: handleDownload 
        },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: handleDeleteMediaFromViewer 
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleDeleteMediaFromViewer = async () => {
    if (!selectedMedia?.message?._id) return;
    
    Alert.alert(
      'Delete Message',
      'Are you sure you want to delete this message? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              closeMediaViewer();
              
              // Optimistically remove from UI
              const messageId = selectedMedia.message._id;
              setMessages((prev) => prev.filter(msg => msg._id !== messageId));
              
              // Delete from backend
              await messageApi.deleteMessage(messageId);
              
              console.log('✅ Message deleted successfully');
            } catch (error) {
              console.error('❌ Error deleting message:', error);
              Alert.alert('Error', 'Failed to delete message');
              // Reload messages on error
              loadMessages();
            }
          }
        },
      ]
    );
  };

  const handleDeleteSelected = async () => {
    if (selectedMessages.length === 0) return;
    
    Alert.alert(
      'Delete Messages',
      `Are you sure you want to delete ${selectedMessages.length} message(s)? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              // Optimistically remove from UI
              const messageIds = selectedMessages;
              setMessages((prev) => prev.filter(msg => !messageIds.includes(msg._id)));
              
              // Exit selection mode
              setSelectionMode(false);
              setSelectedMessages([]);
              
              // Delete from backend
              for (const messageId of messageIds) {
                await messageApi.deleteMessage(messageId);
              }
              
              console.log('✅ Messages deleted successfully');
            } catch (error) {
              console.error('❌ Error deleting messages:', error);
              Alert.alert('Error', 'Failed to delete some messages');
              // Reload messages on error
              loadMessages();
            }
          }
        },
      ]
    );
  };

  const toggleMessageSelection = (messageId) => {
    if (!selectionMode) {
      // Enter selection mode
      setSelectionMode(true);
      setSelectedMessages([messageId]);
    } else {
      // Toggle selection
      setSelectedMessages((prev) => {
        if (prev.includes(messageId)) {
          const newSelection = prev.filter(id => id !== messageId);
          // Exit selection mode if no messages selected
          if (newSelection.length === 0) {
            setSelectionMode(false);
          }
          return newSelection;
        } else {
          return [...prev, messageId];
        }
      });
    }
  };

  // Render read receipt ticks
  const renderReadReceipt = (message) => {
    if (message.senderId !== authUser._id) return null; // Only show for sent messages
    
    // Show clock icon while uploading
    if (message.isUploading) {
      return <Ionicons name="time-outline" size={14} color={colors.textSecondary} />;
    }
    
    const status = message.isOptimistic ? 'sending' : (message.status || 'sent');
    
    switch (status) {
      case 'sending':
        return <Ionicons name="time-outline" size={14} color={colors.textSecondary} />;
      case 'sent':
        return <Ionicons name="checkmark" size={16} color={colors.textSecondary} />;
      case 'delivered':
        return (
          <View style={{ flexDirection: 'row', marginLeft: -4 }}>
            <Ionicons name="checkmark" size={16} color={colors.textSecondary} />
            <Ionicons name="checkmark" size={16} color={colors.textSecondary} style={{ marginLeft: -8 }} />
          </View>
        );
      case 'read':
        return (
          <View style={{ flexDirection: 'row', marginLeft: -4 }}>
            <Ionicons name="checkmark" size={16} color="#4FC3F7" />
            <Ionicons name="checkmark" size={16} color="#4FC3F7" style={{ marginLeft: -8 }} />
          </View>
        );
      default:
        return null;
    }
  };

  const renderMessage = useCallback(({ item, index }) => {
    const isMe = item.senderId === authUser._id;
    
    // Since we reversed the array, we need to get the previous message differently
    // In reversed array: index 0 is newest, so previous (older) is at index + 1
    const reversedMessages = [...messages].reverse();
    const prevMessage = index < reversedMessages.length - 1 ? reversedMessages[index + 1] : null;
    
    // Safe date comparison - show date if it's different from previous message
    const showDate = !prevMessage || 
      (item.createdAt && prevMessage.createdAt && 
       new Date(prevMessage.createdAt).toDateString() !== new Date(item.createdAt).toDateString());
    
    const isSelected = selectedMessages.includes(item._id);

    return (
      <View key={item._id || item.tempId || `msg-${index}`}>
        {showDate && item.createdAt && (
          <View style={styles.dateSeparator}>
            <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
          </View>
        )}
        <TouchableOpacity
          onLongPress={() => isMe && toggleMessageSelection(item._id)}
          onPress={() => selectionMode && isMe && toggleMessageSelection(item._id)}
          activeOpacity={0.7}
          disabled={!isMe}
        >
          <View
            style={[
              styles.messageContainer,
              isMe ? styles.myMessage : styles.otherMessage,
              isSelected && styles.selectedMessage,
            ]}
          >
            {isSelected && (
              <View style={styles.selectionCheckbox}>
                <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
              </View>
            )}
            <View
              style={[
                styles.messageBubble,
                isMe ? styles.myMessageBubble : styles.otherMessageBubble,
                isSelected && styles.selectedMessageBubble,
              ]}
            >
            {item.fileUrl && (
              <View style={styles.messageFile}>
                {item.fileType === 'image' ? (
                  <TouchableOpacity 
                    onPress={() => {
                      if (selectionMode && isMe) {
                        toggleMessageSelection(item._id);
                      } else {
                        openMediaViewer({ 
                          type: 'image', 
                          fileUrl: item.fileUrl, 
                          fileName: item.fileName,
                          message: item 
                        });
                      }
                    }}
                    onLongPress={() => isMe && toggleMessageSelection(item._id)}
                    activeOpacity={0.9}
                  >
                    <Image 
                      source={{ uri: item.fileUrl }} 
                      style={styles.messageImage}
                      resizeMode="cover"
                    />
                  </TouchableOpacity>
                ) : item.fileType === 'video' ? (
                  <TouchableOpacity 
                    onPress={() => {
                      if (selectionMode && isMe) {
                        toggleMessageSelection(item._id);
                      } else {
                        openMediaViewer({ 
                          type: 'video', 
                          fileUrl: item.fileUrl, 
                          fileName: item.fileName,
                          message: item 
                        });
                      }
                    }}
                    onLongPress={() => isMe && toggleMessageSelection(item._id)}
                    activeOpacity={0.9}
                  >
                    <View style={styles.messageVideoContainer}>
                      <Video
                        source={{ uri: item.fileUrl }}
                        style={styles.messageVideoThumbnail}
                        resizeMode="cover"
                        shouldPlay={false}
                        isLooping={false}
                        isMuted={true}
                        usePoster={true}
                      />
                      <View style={styles.videoPlayOverlay}>
                        <Ionicons name="play-circle" size={60} color="rgba(255, 255, 255, 0.9)" />
                      </View>
                    </View>
                  </TouchableOpacity>
                ) : item.fileType === 'audio' ? (
                  <TouchableOpacity 
                    onPress={() => {
                      if (selectionMode && isMe) {
                        toggleMessageSelection(item._id);
                      } else {
                        openMediaViewer({ 
                          type: 'audio', 
                          fileUrl: item.fileUrl, 
                          fileName: item.fileName,
                          message: item 
                        });
                      }
                    }}
                    onLongPress={() => isMe && toggleMessageSelection(item._id)}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.messageAudio, isMe && styles.messageAudioSent]}>
                      <View style={[styles.audioIconContainer, isMe && styles.audioIconContainerSent]}>
                        <Ionicons name="musical-notes" size={20} color={isMe ? colors.primary : colors.white} />
                      </View>
                      <View style={styles.audioInfo}>
                        <Text style={[styles.audioFileName, isMe && styles.audioFileNameSent]} numberOfLines={1}>
                          {item.fileName || 'Audio'}
                        </Text>
                        <Text style={[styles.audioSubtext, isMe && styles.audioSubtextSent]}>
                          Audio file
                        </Text>
                      </View>
                      <Ionicons name="play-circle" size={32} color={isMe ? colors.white : colors.primary} />
                    </View>
                  </TouchableOpacity>
                ) : item.fileType === 'pdf' ? (
                  <TouchableOpacity 
                    onPress={() => {
                      if (selectionMode && isMe) {
                        toggleMessageSelection(item._id);
                      } else {
                        openMediaViewer({ 
                          type: 'pdf', 
                          fileUrl: item.fileUrl, 
                          fileName: item.fileName,
                          message: item 
                        });
                      }
                    }}
                    onLongPress={() => isMe && toggleMessageSelection(item._id)}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.messagePdf, isMe && styles.messagePdfSent]}>
                      <View style={[styles.pdfIconContainer, isMe && styles.pdfIconContainerSent]}>
                        <Ionicons name="document-text" size={20} color={colors.white} />
                      </View>
                      <View style={styles.pdfInfo}>
                        <Text style={[styles.pdfFileName, isMe && styles.pdfFileNameSent]} numberOfLines={1}>
                          {item.fileName || 'PDF Document'}
                        </Text>
                        <Text style={[styles.pdfSubtext, isMe && styles.pdfSubtextSent]}>
                          PDF Document
                        </Text>
                      </View>
                      <Ionicons name="download-outline" size={20} color={isMe ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.5)'} />
                    </View>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity 
                    onPress={() => {
                      if (selectionMode && isMe) {
                        toggleMessageSelection(item._id);
                      } else {
                        openMediaViewer({ 
                          type: 'document', 
                          fileUrl: item.fileUrl, 
                          fileName: item.fileName,
                          message: item 
                        });
                      }
                    }}
                    onLongPress={() => isMe && toggleMessageSelection(item._id)}
                  >
                    <View style={styles.messageDocument}>
                      <Ionicons name="document" size={24} color={isMe ? colors.white : colors.primary} style={styles.documentIcon} />
                      <Text style={[styles.documentName, isMe && { color: colors.white }]} numberOfLines={1}>
                        {item.fileName || 'Document'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                )}
              </View>
            )}
            {item.message ? (
              <View>
                <Text
                  style={[
                    styles.messageText,
                    isMe ? styles.myMessageText : styles.otherMessageText,
                  ]}
                >
                  {item.message}
                  {'  '}
                  <Text style={{ fontSize: 11, color: 'transparent' }}>
                    {formatTime(item.createdAt)} {isMe && '✓✓'}
                  </Text>
                </Text>
              </View>
            ) : !item.fileUrl && (
              <View>
                <Text
                  style={[
                    styles.messageText,
                    isMe ? styles.myMessageText : styles.otherMessageText,
                    { fontStyle: 'italic', opacity: 0.7 }
                  ]}
                >
                  [Message content unavailable]
                </Text>
              </View>
            )}
            <View style={{ 
              flexDirection: 'row', 
              alignItems: 'center', 
              justifyContent: 'flex-end',
              marginTop: -18,
              gap: 4
            }}>
              <Text
                style={[
                  styles.messageTime,
                  isMe ? styles.myMessageTime : styles.otherMessageTime,
                ]}
              >
                {formatTime(item.createdAt)}
              </Text>
              {isMe && renderReadReceipt(item)}
            </View>
          </View>
          </View>
        </TouchableOpacity>
      </View>
    );
  }, [authUser._id, messages, selectedMessages, selectionMode, toggleMessageSelection, openMediaViewer, formatTime, formatDate, renderReadReceipt]);

  if (loading && messages.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading messages...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {messages.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconContainer}>
            <Ionicons name="chatbubbles-outline" size={64} color={colors.textSecondary} />
          </View>
          <Text style={styles.emptyText}>No messages yet</Text>
          <Text style={styles.emptySubtext}>Start the conversation!</Text>
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={[...messages].reverse()}
          renderItem={renderMessage}
          keyExtractor={(item, index) => item._id || item.tempId || `msg-${index}`}
          contentContainerStyle={styles.messagesList}
          extraData={selectedMessages}
          inverted={true}
          maintainVisibleContentPosition={{
            minIndexForVisible: 0,
            autoscrollToTopThreshold: 10,
          }}
          removeClippedSubviews={true}
          maxToRenderPerBatch={10}
          windowSize={10}
          initialNumToRender={20}
          updateCellsBatchingPeriod={50}
          onScroll={handleScroll}
          scrollEventThrottle={400}
        />
      )}

      {/* Scroll to Bottom Button */}
      {showScrollToBottom && (
        <TouchableOpacity
          style={styles.scrollToBottomButton}
          onPress={scrollToBottom}
          activeOpacity={0.8}
        >
          <Ionicons name="chevron-down" size={24} color={colors.white} />
        </TouchableOpacity>
      )}

      {/* File Preview */}
      {selectedFile && (
        <View style={styles.filePreviewContainer}>
          {filePreview && selectedFile.type === 'image' ? (
            <View style={styles.imagePreview}>
              <Image source={{ uri: filePreview }} style={styles.previewImage} />
              <TouchableOpacity style={styles.removeFileButton} onPress={removeFile}>
                <Ionicons name="close-circle" size={24} color={colors.error} />
              </TouchableOpacity>
            </View>
          ) : filePreview && selectedFile.type === 'video' ? (
            <View style={styles.videoPreview}>
              <Ionicons name="videocam" size={40} color={colors.primary} />
              <Text style={styles.fileName}>{selectedFile.name}</Text>
              <TouchableOpacity style={styles.removeFileButton} onPress={removeFile}>
                <Ionicons name="close-circle" size={24} color={colors.error} />
              </TouchableOpacity>
            </View>
          ) : selectedFile.type === 'audio' ? (
            <View style={styles.documentPreview}>
              <Ionicons name="musical-notes" size={40} color={colors.primary} />
              <Text style={styles.fileName} numberOfLines={1}>{selectedFile.name}</Text>
              <TouchableOpacity style={styles.removeFileButton} onPress={removeFile}>
                <Ionicons name="close-circle" size={24} color={colors.error} />
              </TouchableOpacity>
            </View>
          ) : selectedFile.type === 'pdf' ? (
            <View style={styles.documentPreview}>
              <Ionicons name="document-text" size={40} color={colors.error} />
              <Text style={styles.fileName} numberOfLines={1}>{selectedFile.name}</Text>
              <TouchableOpacity style={styles.removeFileButton} onPress={removeFile}>
                <Ionicons name="close-circle" size={24} color={colors.error} />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.documentPreview}>
              <Ionicons name="document" size={40} color={colors.primary} />
              <Text style={styles.fileName} numberOfLines={1}>{selectedFile.name}</Text>
              <TouchableOpacity style={styles.removeFileButton} onPress={removeFile}>
                <Ionicons name="close-circle" size={24} color={colors.error} />
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      <View style={styles.inputContainer}>
        <View style={styles.inputWrapper}>
          <TouchableOpacity
            style={styles.attachButtonInside}
            onPress={showAttachmentOptions}
          >
            <Ionicons name="add-circle-outline" size={24} color={colors.primary} />
          </TouchableOpacity>

          <TextInput
            style={styles.input}
            placeholder="Type a message..."
            placeholderTextColor={colors.placeholder}
            value={text}
            onChangeText={setText}
            multiline
            maxLength={1000}
          />
        </View>

        <TouchableOpacity
          style={[styles.sendButton, (!text.trim() && !selectedFile || sending) && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={(!text.trim() && !selectedFile) || sending}
        >
          {sending ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <Ionicons
              name="send"
              size={20}
              color={(text.trim() || selectedFile) ? colors.white : colors.textSecondary}
            />
          )}
        </TouchableOpacity>
      </View>

      {/* Media Viewer Modal */}
      <Modal
        visible={mediaViewerVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={closeMediaViewer}
      >
        <View style={styles.mediaViewerContainer}>
          {/* Header */}
          <View style={styles.mediaViewerHeader}>
            <TouchableOpacity onPress={closeMediaViewer} style={styles.mediaViewerButton}>
              <Ionicons name="close" size={28} color={colors.white} />
            </TouchableOpacity>
            <View style={styles.mediaViewerHeaderInfo}>
              <Text style={styles.mediaViewerTitle} numberOfLines={1}>
                {selectedMedia?.fileName || 'Media'}
              </Text>
              <Text style={styles.mediaViewerSubtitle}>
                {selectedMedia?.message?.createdAt ? 
                  new Date(selectedMedia.message.createdAt).toLocaleString() : ''}
              </Text>
            </View>
            <TouchableOpacity onPress={showMediaOptions} style={styles.mediaViewerButton}>
              <Ionicons name="ellipsis-vertical" size={24} color={colors.white} />
            </TouchableOpacity>
          </View>

          {/* Media Content */}
          <View style={styles.mediaViewerContent}>
            {selectedMedia?.type === 'image' && (
              <Image
                source={{ uri: selectedMedia.fileUrl }}
                style={styles.fullScreenImage}
                resizeMode="contain"
              />
            )}
            
            {selectedMedia?.type === 'video' && (
              <Video
                ref={videoRef}
                source={{ uri: selectedMedia.fileUrl }}
                style={styles.fullScreenVideo}
                useNativeControls
                resizeMode="contain"
                shouldPlay
              />
            )}

            {selectedMedia?.type === 'audio' && (
              <View style={styles.audioViewerContent}>
                <Ionicons name="musical-notes" size={80} color={colors.primary} />
                <Text style={styles.documentViewerTitle}>{selectedMedia.fileName}</Text>
                <Video
                  ref={videoRef}
                  source={{ uri: selectedMedia.fileUrl }}
                  style={styles.audioPlayer}
                  useNativeControls
                  shouldPlay
                />
              </View>
            )}

            {(selectedMedia?.type === 'pdf' || selectedMedia?.type === 'document') && (
              <View style={styles.documentViewerContent}>
                <Ionicons 
                  name={selectedMedia?.type === 'pdf' ? "document-text" : "document"} 
                  size={80} 
                  color={selectedMedia?.type === 'pdf' ? colors.error : colors.white} 
                />
                <Text style={styles.documentViewerTitle}>{selectedMedia.fileName}</Text>
                <TouchableOpacity style={styles.downloadButton} onPress={handleDownload}>
                  <Ionicons name="download-outline" size={24} color={colors.white} />
                  <Text style={styles.downloadButtonText}>Open Document</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Footer with download button */}
          {(selectedMedia?.type === 'pdf' || selectedMedia?.type === 'document') && (
            <View style={styles.mediaViewerFooter}>
              <TouchableOpacity style={styles.downloadButton} onPress={handleDownload}>
                <Ionicons name="download-outline" size={24} color={colors.white} />
                <Text style={styles.downloadButtonText}>Open Document</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  // Header Styles
  headerContainer: {
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    height: 60,
  },
  backButton: {
    padding: spacing.xs,
    marginRight: spacing.sm,
  },
  userInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
    marginRight: spacing.sm,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  avatarPlaceholder: {
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    ...typography.body1,
    color: colors.white,
    fontWeight: 'bold',
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.background,
  },
  online: {
    backgroundColor: colors.online,
  },
  offline: {
    backgroundColor: colors.textSecondary,
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    ...typography.body1,
    color: colors.text,
    fontWeight: '600',
    fontSize: 16,
  },
  userStatus: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  headerButton: {
    padding: spacing.sm,
    borderRadius: 20,
  },
  
  // Chat Styles
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  loadingText: {
    ...typography.body1,
    color: colors.textSecondary,
    marginTop: spacing.md,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  emptyIconContainer: {
    marginBottom: spacing.lg,
  },
  emptyText: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  emptySubtext: {
    ...typography.body1,
    color: colors.textSecondary,
  },
  messagesList: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  dateSeparator: {
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  dateText: {
    ...typography.caption,
    color: colors.textSecondary,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 12,
  },
  messageContainer: {
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  myMessage: {
    alignSelf: 'flex-end',
    maxWidth: '85%', // Maximum width for long messages
    minWidth: 100, // Minimum width for short messages
  },
  otherMessage: {
    alignSelf: 'flex-start',
    maxWidth: '85%', // Maximum width for long messages
    minWidth: 100, // Minimum width for short messages
  },
  messageBubble: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    overflow: 'hidden',
  },
  myMessageBubble: {
    backgroundColor: '#2F80ED', // Modern blue color
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 2, // Small tail on bottom right
  },
  otherMessageBubble: {
    backgroundColor: '#2A2F32', // Dark gray like WhatsApp
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderBottomLeftRadius: 2, // Small tail on bottom left
    borderBottomRightRadius: 8,
  },
  fileName: {
    ...typography.body2,
    color: colors.text,
  },
  messageText: {
    ...typography.body1,
    fontSize: 16,
    lineHeight: 22,
  },
  myMessageText: {
    color: colors.white,
  },
  otherMessageText: {
    color: colors.white,
  },
  messageTime: {
    ...typography.caption,
    fontSize: 11,
    marginLeft: 4,
  },
  myMessageTime: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  otherMessageTime: {
    color: 'rgba(255, 255, 255, 0.5)',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.inputBackground,
    borderRadius: 20,
    marginRight: spacing.sm,
  },
  attachButtonInside: {
    paddingLeft: spacing.sm,
    paddingRight: spacing.xs,
    paddingVertical: spacing.sm,
  },
  attachButton: {
    padding: spacing.xs,
  },
  input: {
    flex: 1,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.sm,
    paddingRight: spacing.md,
    maxHeight: 100,
    ...typography.body1,
    color: colors.text,
  },
  sendButton: {
    backgroundColor: colors.primary,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: colors.surface,
  },
  // Scroll to bottom button
  scrollToBottomButton: {
    position: 'absolute',
    right: spacing.lg,
    bottom: 80,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  // File preview styles
  filePreviewContainer: {
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  imagePreview: {
    position: 'relative',
    alignSelf: 'flex-start',
  },
  previewImage: {
    width: 200,
    height: 200,
    borderRadius: 12,
  },
  videoPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.background,
    borderRadius: 12,
  },
  documentPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.background,
    borderRadius: 12,
  },
  fileName: {
    ...typography.body2,
    color: colors.text,
    flex: 1,
    marginLeft: spacing.sm,
  },
  removeFileButton: {
    marginLeft: spacing.sm,
  },
  // File display in messages
  messageFile: {
    marginHorizontal: -spacing.md,
    marginTop: -spacing.sm,
    marginBottom: -spacing.sm,
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    overflow: 'hidden',
  },
  messageImage: {
    width: 280,
    height: 320,
  },
  messageVideoContainer: {
    width: 280,
    height: 320,
    position: 'relative',
  },
  messageVideoThumbnail: {
    width: 280,
    height: 320,
  },
  videoPlayOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  messageVideo: {
    width: 280,
    height: 320,
    borderRadius: 8,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  messageDocument: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    marginBottom: spacing.xs,
    minWidth: 200,
  },
  documentIcon: {
    marginRight: spacing.sm,
  },
  documentName: {
    ...typography.body2,
    color: colors.text,
    flex: 1,
  },
  // Audio message styles
  messageAudio: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    paddingBottom: spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    minWidth: 260,
    maxWidth: 300,
  },
  messageAudioSent: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  audioIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  audioIconContainerSent: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  audioInfo: {
    flex: 1,
    marginRight: spacing.md,
  },
  audioFileName: {
    ...typography.body2,
    color: colors.white,
    fontWeight: '500',
    marginBottom: 2,
  },
  audioFileNameSent: {
    color: colors.white,
  },
  audioSubtext: {
    ...typography.caption,
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 11,
  },
  audioSubtextSent: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  // PDF message styles
  messagePdf: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    paddingBottom: spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    minWidth: 260,
    maxWidth: 300,
  },
  messagePdfSent: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  pdfIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.error,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  pdfIconContainerSent: {
    backgroundColor: 'rgba(239, 68, 68, 0.9)',
  },
  pdfInfo: {
    flex: 1,
    marginRight: spacing.md,
  },
  pdfFileName: {
    ...typography.body2,
    color: colors.white,
    fontWeight: '500',
    marginBottom: 2,
  },
  pdfFileNameSent: {
    color: colors.white,
  },
  pdfSubtext: {
    ...typography.caption,
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 11,
  },
  pdfSubtextSent: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  // Media Viewer Styles
  mediaViewerContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
  },
  mediaViewerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingBottom: spacing.sm,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    gap: spacing.sm,
  },
  mediaViewerButton: {
    padding: spacing.sm,
  },
  mediaViewerHeaderInfo: {
    flex: 1,
    marginHorizontal: spacing.sm,
  },
  mediaViewerTitle: {
    ...typography.body1,
    color: colors.white,
    fontWeight: '600',
    fontSize: 14,
  },
  mediaViewerSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
    fontSize: 11,
  },
  mediaViewerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  mediaViewerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT - 200,
  },
  fullScreenVideo: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT - 200,
  },
  documentViewerContent: {
    alignItems: 'center',
    padding: spacing.xl,
  },
  documentViewerTitle: {
    ...typography.h3,
    color: colors.white,
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
    textAlign: 'center',
  },
  audioViewerContent: {
    alignItems: 'center',
    padding: spacing.xl,
    width: '100%',
  },
  audioPlayer: {
    width: SCREEN_WIDTH - 40,
    height: 60,
    backgroundColor: 'transparent',
  },
  mediaViewerFooter: {
    padding: spacing.lg,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    alignItems: 'center',
  },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 25,
    gap: spacing.sm,
  },
  downloadButtonText: {
    ...typography.button,
    color: colors.white,
  },
  // Selection mode styles
  selectedMessage: {
    backgroundColor: 'rgba(47, 128, 237, 0.1)',
    borderRadius: 8,
    marginVertical: 2,
  },
  selectedMessageBubble: {
    opacity: 0.9,
  },
  selectionCheckbox: {
    position: 'absolute',
    left: -30,
    top: '50%',
    marginTop: -12,
    zIndex: 10,
  },
});

export default ChatScreen;
