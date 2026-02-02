import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  TextInput,
  StatusBar,
  Platform,
  Image,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { userApi } from '../../services/api/userApi';
import { messageApi } from '../../services/api/messageApi';
import socketService from '../../services/socket/socketService';
import { SCREEN_NAMES } from '../../utils/constants';
import { colors } from '../../styles/colors';
import { typography } from '../../styles/typography';
import { spacing } from '../../styles/spacing';
import { chatterCache } from '../../utils/cache';

const HomeScreen = ({ navigation }) => {
  const [chatters, setChatters] = React.useState([]);
  const [filteredChatters, setFilteredChatters] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const [initialLoad, setInitialLoad] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [lastMessages, setLastMessages] = React.useState({});
  const [unreadCounts, setUnreadCounts] = React.useState({}); // Track unread counts
  const [onlineUsers, setOnlineUsers] = React.useState([]); // Track online users
  
  // New chat modal states
  const [showNewChatModal, setShowNewChatModal] = React.useState(false);
  const [allUsers, setAllUsers] = React.useState([]);
  const [filteredUsers, setFilteredUsers] = React.useState([]);
  const [userSearchQuery, setUserSearchQuery] = React.useState('');
  const [loadingUsers, setLoadingUsers] = React.useState(false);

  useEffect(() => {
    filterChatters();
  }, [searchQuery, chatters]);

  useEffect(() => {
    filterUsers();
  }, [userSearchQuery, allUsers]);

  // Load chatters on initial mount and when screen comes into focus
  useEffect(() => {
    // Load on initial mount
    loadChatters();

    // Don't add focus listener - socket events handle all updates
    // This prevents visual jumps when returning from chat
    
  }, [navigation]);

  // Listen for online users
  useEffect(() => {
    const handleOnlineUsers = (userIds) => {
      console.log('👥 Online users updated in HomeScreen:', userIds);
      setOnlineUsers(userIds);
    };

    // Initialize with current online users immediately
    const currentOnlineUsers = socketService.getCurrentOnlineUsers();
    console.log('👥 HomeScreen - Initial online users:', currentOnlineUsers);
    setOnlineUsers(currentOnlineUsers);

    const cleanup = socketService.onOnlineUsers(handleOnlineUsers);

    return () => {
      cleanup(); // Remove this specific callback
    };
  }, []);

  // Listen for new messages to update unread counts and last messages
  useEffect(() => {
    const handleNewMessage = (newMessage) => {
      console.log('📨 HomeScreen received new message:', newMessage);
      
      // Update cache instead of invalidating
      const cached = chatterCache.get('chatters');
      if (cached) {
        // Update last message for this user
        cached.lastMessages[newMessage.senderId] = newMessage;
        
        // Increment unread count
        cached.unreadCounts[newMessage.senderId] = (cached.unreadCounts[newMessage.senderId] || 0) + 1;
        
        // Move chatter to top in cached data
        const chatterIndex = cached.chatters.findIndex(c => c._id === newMessage.senderId);
        if (chatterIndex > -1) {
          const updatedChatters = [...cached.chatters];
          const [chatter] = updatedChatters.splice(chatterIndex, 1);
          cached.chatters = [chatter, ...updatedChatters];
        }
        
        // Update cache with modified data
        chatterCache.set('chatters', cached);
        console.log('✅ Updated cache with new message');
      } else {
        // No cache exists, invalidate to force reload
        chatterCache.invalidate('chatters');
      }
      
      // Update state
      setLastMessages((prev) => ({
        ...prev,
        [newMessage.senderId]: newMessage,
      }));

      // Increment unread count for this user (only if message is from someone else)
      setUnreadCounts((prev) => ({
        ...prev,
        [newMessage.senderId]: (prev[newMessage.senderId] || 0) + 1,
      }));

      // Move this chatter to the top of the list
      setChatters((prevChatters) => {
        const chatterIndex = prevChatters.findIndex(c => c._id === newMessage.senderId);
        if (chatterIndex > -1) {
          const updatedChatters = [...prevChatters];
          const [chatter] = updatedChatters.splice(chatterIndex, 1);
          return [chatter, ...updatedChatters];
        } else {
          // If chatter not in list, reload chatters to include them
          loadChatters();
          return prevChatters;
        }
      });
    };

    // Listen for message sent events (when YOU send a message)
    const handleMessageSent = (data) => {
      console.log('📤 HomeScreen - Message sent:', data);
      
      if (data.message) {
        const sentMessage = data.message;
        
        // Update cache instead of invalidating
        const cached = chatterCache.get('chatters');
        if (cached) {
          // Update last message for the receiver
          cached.lastMessages[sentMessage.receiverId] = sentMessage;
          
          // Move chatter to top in cached data
          const chatterIndex = cached.chatters.findIndex(c => c._id === sentMessage.receiverId);
          if (chatterIndex > -1) {
            const updatedChatters = [...cached.chatters];
            const [chatter] = updatedChatters.splice(chatterIndex, 1);
            cached.chatters = [chatter, ...updatedChatters];
          }
          
          // Update cache with modified data
          chatterCache.set('chatters', cached);
          console.log('✅ Updated cache with sent message');
        } else {
          // No cache exists, invalidate to force reload
          chatterCache.invalidate('chatters');
        }
        
        // Update state
        setLastMessages((prev) => ({
          ...prev,
          [sentMessage.receiverId]: sentMessage,
        }));

        // Move this chatter to the top of the list
        setChatters((prevChatters) => {
          const chatterIndex = prevChatters.findIndex(c => c._id === sentMessage.receiverId);
          if (chatterIndex > -1) {
            const updatedChatters = [...prevChatters];
            const [chatter] = updatedChatters.splice(chatterIndex, 1);
            return [chatter, ...updatedChatters];
          }
          return prevChatters;
        });
      }
    };

    // Listen for message delivered events (when you send a message)
    const handleMessageDelivered = (data) => {
      console.log('✅ HomeScreen - Message delivered:', data);
      // Update last message if it's your sent message
      // This helps show your sent message in the chat list
    };

    // Listen for message read events to clear unread counts
    const handleMessageRead = (data) => {
      console.log('👁️ HomeScreen - Message read:', data);
      // When you read messages in ChatScreen, this event fires
      // We don't need to do anything here as unread count is cleared when opening chat
    };

    socketService.onReceiveMessage(handleNewMessage);
    socketService.onMessageSent(handleMessageSent);
    socketService.onMessageDelivered(handleMessageDelivered);
    socketService.on('messageRead', handleMessageRead);

    return () => {
      socketService.off('newMessage');
      socketService.off('messageSent');
      socketService.off('messageDelivered');
      socketService.off('messageRead');
    };
  }, []);

  const loadChatters = async (forceRefresh = false) => {
    try {
      // Check cache first (unless force refresh)
      if (!forceRefresh) {
        const cached = chatterCache.get('chatters');
        if (cached) {
          console.log('✅ Using cached chatters');
          setChatters(cached.chatters || []);
          setLastMessages(cached.lastMessages || {});
          setUnreadCounts(cached.unreadCounts || {});
          
          // Still show as not loading since we have data
          if (initialLoad) {
            setInitialLoad(false);
          }
          
          // Fetch fresh data in background to update cache
          fetchFreshChatters();
          return;
        }
      }

      // Fetch fresh data
      await fetchFreshChatters();
    } catch (error) {
      console.error('❌ Error loading chatters:', error);
    }
  };

  const fetchFreshChatters = async () => {
    try {
      // Only show loading spinner on initial load
      if (initialLoad) {
        setLoading(true);
      }
      console.log('📞 Fetching current chatters...');
      
      const response = await userApi.getCurrentChatters();
      console.log('✅ Chatters Response:', response);
      
      setChatters(response || []);
      
      // Fetch last message for each chatter
      if (response && response.length > 0) {
        await fetchLastMessages(response);
      }
      
      if (initialLoad) {
        setInitialLoad(false);
      }
    } catch (error) {
      console.error('❌ Error fetching chatters:', error);
    } finally {
      if (initialLoad) {
        setLoading(false);
      }
    }
  };

  const fetchLastMessages = async (users) => {
    const messagesMap = {};
    const unreadMap = {};
    
    for (const user of users) {
      try {
        const messages = await messageApi.getMessages(user._id);
        if (messages && messages.length > 0) {
          messagesMap[user._id] = messages[messages.length - 1]; // Get last message
          
          // Count unread messages (messages from this user that are not read)
          const unreadCount = messages.filter(
            msg => msg.senderId === user._id && msg.status !== 'read'
          ).length;
          unreadMap[user._id] = unreadCount;
        }
      } catch (error) {
        console.error(`Error fetching messages for ${user._id}:`, error);
      }
    }
    
    setLastMessages(messagesMap);
    setUnreadCounts(unreadMap);
    
    // Sort chatters by most recent message time
    const sortedChatters = [...users].sort((a, b) => {
      const lastMsgA = messagesMap[a._id];
      const lastMsgB = messagesMap[b._id];
      
      if (!lastMsgA && !lastMsgB) return 0;
      if (!lastMsgA) return 1;
      if (!lastMsgB) return -1;
      
      return new Date(lastMsgB.createdAt) - new Date(lastMsgA.createdAt);
    });
    
    setChatters(sortedChatters);
    
    // Cache the complete data
    chatterCache.set('chatters', {
      chatters: sortedChatters,
      lastMessages: messagesMap,
      unreadCounts: unreadMap,
    });
  };

  const filterChatters = () => {
    if (!searchQuery.trim()) {
      setFilteredChatters(chatters);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = chatters.filter((chatter) => {
      // Search by name or username only
      const nameMatch = chatter.fullname?.toLowerCase().includes(query) || 
                       chatter.username?.toLowerCase().includes(query);
      
      return nameMatch;
    });

    setFilteredChatters(filtered);
  };

  const handleNewChatPress = async () => {
    setShowNewChatModal(true);
    await loadAllUsers();
  };

  const loadAllUsers = async () => {
    try {
      setLoadingUsers(true);
      const response = await userApi.searchUsers('');
      // Sort users alphabetically by fullname or username
      const sortedUsers = (response || []).sort((a, b) => {
        const nameA = (a.fullname || a.username || '').toLowerCase();
        const nameB = (b.fullname || b.username || '').toLowerCase();
        return nameA.localeCompare(nameB);
      });
      setAllUsers(sortedUsers);
      setFilteredUsers(sortedUsers);
    } catch (error) {
      console.error('Error loading users:', error);
    } finally {
      setLoadingUsers(false);
    }
  };

  const filterUsers = () => {
    if (!userSearchQuery.trim()) {
      setFilteredUsers(allUsers);
      return;
    }

    const query = userSearchQuery.toLowerCase();
    const filtered = allUsers.filter((user) => {
      const nameMatch = user.fullname?.toLowerCase().includes(query) || 
                       user.username?.toLowerCase().includes(query);
      return nameMatch;
    });

    // Keep alphabetical order in filtered results
    const sortedFiltered = filtered.sort((a, b) => {
      const nameA = (a.fullname || a.username || '').toLowerCase();
      const nameB = (b.fullname || b.username || '').toLowerCase();
      return nameA.localeCompare(nameB);
    });

    setFilteredUsers(sortedFiltered);
  };

  const handleStartChat = (user) => {
    setShowNewChatModal(false);
    setUserSearchQuery('');
    navigation.navigate(SCREEN_NAMES.CHAT, { user });
  };

  const closeModal = () => {
    setShowNewChatModal(false);
    setUserSearchQuery('');
  };

  const handleChatPress = (user) => {
    console.log('💬 Opening chat with:', user.username);
    
    // Clear unread count for this user
    setUnreadCounts((prev) => ({
      ...prev,
      [user._id]: 0,
    }));
    
    navigation.navigate(SCREEN_NAMES.CHAT, { user });
  };

  const renderChatter = ({ item }) => {
    const lastMsg = lastMessages[item._id];
    const lastMessageText = lastMsg?.message || (lastMsg?.fileUrl ? '📎 File' : 'Tap to open chat');
    const lastMessageTime = lastMsg?.createdAt ? formatTime(lastMsg.createdAt) : '';
    const unreadCount = unreadCounts[item._id] || 0;
    const isOnline = onlineUsers.includes(item._id);
    
    return (
      <TouchableOpacity
        style={styles.conversationItem}
        onPress={() => handleChatPress(item)}
      >
        <View style={styles.avatarWrapper}>
          {item.profilepic ? (
            <Image
              source={{ uri: item.profilepic }}
              style={styles.avatar}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {item.fullname?.charAt(0).toUpperCase() || item.username?.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          {isOnline && <View style={styles.onlineIndicator} />}
        </View>
        
        <View style={styles.conversationContent}>
          <View style={styles.conversationHeader}>
            <Text style={styles.name}>{item.fullname || item.username}</Text>
            {lastMessageTime && <Text style={styles.time}>{lastMessageTime}</Text>}
          </View>
          
          <View style={styles.conversationFooter}>
            <Text style={[styles.lastMessage, unreadCount > 0 && { fontWeight: '600' }]} numberOfLines={1}>
              {lastMessageText}
            </Text>
            {unreadCount > 0 && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadText}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const formatTime = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '';
    
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffInHours < 48) {
      return 'Yesterday';
    } else if (diffInHours < 168) {
      return date.toLocaleDateString([], { weekday: 'short' });
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  if (loading && chatters.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading conversations...</Text>
      </View>
    );
  }

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <Text style={styles.headerTitle}>ChatSphere</Text>
            <TouchableOpacity style={styles.composeButton}>
              <Ionicons name="create-outline" size={24} color={colors.primary} />
            </TouchableOpacity>
          </View>
          
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color={colors.textSecondary} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search chats..."
            placeholderTextColor={colors.placeholder}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearButton}>
              <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <FlatList
        data={filteredChatters}
        renderItem={renderChatter}
        keyExtractor={(item) => item._id}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => loadChatters(true)} // Force refresh
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            {searchQuery ? (
              <>
                <Ionicons name="search-outline" size={64} color={colors.textSecondary} />
                <Text style={styles.emptyText}>No results found</Text>
                <Text style={styles.emptySubtext}>
                  Try searching with different keywords
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.emptyText}>No conversations yet</Text>
                <Text style={styles.emptySubtext}>
                  Go to Contacts tab to start chatting
                </Text>
              </>
            )}
          </View>
        }
      />
      
      <TouchableOpacity style={styles.fab} onPress={handleNewChatPress}>
        <Ionicons name="add" size={28} color={colors.white} />
      </TouchableOpacity>

      {/* New Chat Modal */}
      <Modal
        visible={showNewChatModal}
        animationType="slide"
        transparent={false}
        onRequestClose={closeModal}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={closeModal} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>New Chat</Text>
            <View style={styles.placeholder} />
          </View>

          <View style={styles.modalSearchContainer}>
            <Ionicons name="search" size={20} color={colors.textSecondary} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search users..."
              placeholderTextColor={colors.placeholder}
              value={userSearchQuery}
              onChangeText={setUserSearchQuery}
              autoFocus
            />
            {userSearchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setUserSearchQuery('')} style={styles.clearButton}>
                <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>

          {loadingUsers ? (
            <View style={styles.centerContainer}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.loadingText}>Loading users...</Text>
            </View>
          ) : (
            <FlatList
              data={filteredUsers}
              keyExtractor={(item) => item._id}
              renderItem={({ item }) => {
                const isOnline = onlineUsers.includes(item._id);
                return (
                  <TouchableOpacity
                    style={styles.userItem}
                    onPress={() => handleStartChat(item)}
                  >
                    <View style={styles.avatarWrapper}>
                      {item.profilepic ? (
                        <Image
                          source={{ uri: item.profilepic }}
                          style={styles.userAvatar}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={styles.userAvatar}>
                          <Text style={styles.userAvatarText}>
                            {item.fullname?.charAt(0).toUpperCase() || item.username?.charAt(0).toUpperCase()}
                          </Text>
                        </View>
                      )}
                      {isOnline && <View style={styles.userOnlineIndicator} />}
                    </View>
                    <View style={styles.userInfo}>
                      <Text style={styles.userName}>{item.fullname || item.username}</Text>
                      <Text style={styles.userUsername}>@{item.username}</Text>
                    </View>
                    <Ionicons name="chatbubble-outline" size={24} color={colors.primary} />
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Ionicons name="people-outline" size={64} color={colors.textSecondary} />
                  <Text style={styles.emptyText}>No users found</Text>
                  <Text style={styles.emptySubtext}>
                    {userSearchQuery ? 'Try a different search' : 'No users available'}
                  </Text>
                </View>
              }
            />
          )}
        </View>
      </Modal>
    </View>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    backgroundColor: colors.background,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  headerTitle: {
    ...typography.h1,
    color: colors.text,
    fontWeight: 'bold',
  },
  composeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.inputBackground,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  searchIcon: {
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...typography.body1,
    color: colors.text,
    paddingVertical: spacing.xs,
  },
  clearButton: {
    padding: spacing.xs,
  },
  conversationItem: {
    flexDirection: 'row',
    padding: spacing.md,
    backgroundColor: colors.background,
    alignItems: 'center',
  },
  avatarWrapper: {
    position: 'relative',
    marginRight: spacing.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    ...typography.h3,
    color: colors.white,
    fontWeight: 'bold',
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.online,
    borderWidth: 2,
    borderColor: colors.background,
  },
  conversationContent: {
    flex: 1,
  },
  conversationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  name: {
    ...typography.body1,
    color: colors.text,
    fontWeight: '600',
    fontSize: 17,
  },
  time: {
    ...typography.caption,
    color: colors.primary,
    fontSize: 13,
  },
  conversationFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lastMessage: {
    ...typography.body2,
    color: colors.textSecondary,
    flex: 1,
    fontSize: 15,
  },
  unreadBadge: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    paddingHorizontal: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  unreadText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: 'bold',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    ...typography.h3,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  emptySubtext: {
    ...typography.body1,
    color: colors.textSecondary,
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
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: Platform.OS === 'android' ? spacing.md : spacing.xl,
    paddingBottom: spacing.md,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    padding: spacing.xs,
  },
  modalTitle: {
    ...typography.h2,
    color: colors.text,
    fontWeight: 'bold',
  },
  placeholder: {
    width: 40,
  },
  modalSearchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.inputBackground,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginHorizontal: spacing.md,
    marginVertical: spacing.md,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.surface,
  },
  userAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userOnlineIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.online,
    borderWidth: 2,
    borderColor: colors.background,
  },
  userAvatarText: {
    ...typography.h3,
    color: colors.white,
    fontWeight: 'bold',
  },
  userInfo: {
    flex: 1,
    marginLeft: spacing.sm,
  },
  userName: {
    ...typography.body1,
    color: colors.text,
    fontWeight: '600',
    marginBottom: 4,
  },
  userUsername: {
    ...typography.body2,
    color: colors.textSecondary,
  },
});

export default HomeScreen;
