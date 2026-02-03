import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  StatusBar,
  Platform,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { userApi } from '../../services/api/userApi';
import socketService from '../../services/socket/socketService';
import { SCREEN_NAMES } from '../../utils/constants';
import { colors } from '../../styles/colors';
import { typography } from '../../styles/typography';
import { spacing } from '../../styles/spacing';

const ContactsScreen = ({ navigation }) => {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);

  // Show not implemented alert
  useEffect(() => {
    Alert.alert(
      'Feature Notice',
      'This is the Contacts/Calls tab. Voice and video calling features are not implemented yet. You can still search for users and start chatting with them.',
      [{ text: 'OK' }]
    );
  }, []);

  useEffect(() => {
    loadUsers();
  }, []);

  // Listen for online users
  useEffect(() => {
    const handleOnlineUsers = (userIds) => {
      console.log('👥 Online users updated in ContactsScreen:', userIds);
      setOnlineUsers(userIds);
    };

    // Initialize with current online users immediately
    const currentOnlineUsers = socketService.getCurrentOnlineUsers();
    console.log('👥 ContactsScreen - Initial online users:', currentOnlineUsers);
    setOnlineUsers(currentOnlineUsers);

    const cleanup = socketService.onOnlineUsers(handleOnlineUsers);

    return () => {
      cleanup(); // Remove this specific callback
    };
  }, []);

  useEffect(() => {
    const searchUsers = async () => {
      if (searchQuery.trim()) {
        try {
          setLoading(true);
          const response = await userApi.searchUsers(searchQuery);
          setFilteredUsers(response || []);
        } catch (error) {
          console.error('Error searching users:', error);
        } finally {
          setLoading(false);
        }
      } else {
        setFilteredUsers(users);
      }
    };

    const debounceTimer = setTimeout(() => {
      searchUsers();
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [searchQuery]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      // Backend only has search endpoint, so search with empty string to get all users
      const response = await userApi.searchUsers('');
      setUsers(response || []);
      setFilteredUsers(response || []);
    } catch (error) {
      console.error('Error loading users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUserPress = async (user) => {
    // Navigate directly to chat with the user
    navigation.navigate(SCREEN_NAMES.CHAT, { user });
  };

  const handleUserLongPress = (user) => {
    // Navigate to user profile on long press
    navigation.navigate(SCREEN_NAMES.USER_PROFILE, { userId: user._id });
  };

  const renderUser = ({ item }) => {
    const isOnline = onlineUsers.includes(item._id);
    
    return (
      <TouchableOpacity
        style={styles.userItem}
        onPress={() => handleUserPress(item)}
        onLongPress={() => handleUserLongPress(item)}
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
        
        <View style={styles.userInfo}>
          <Text style={styles.name}>{item.fullname || item.username}</Text>
          <Text style={styles.username}>@{item.username}</Text>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => handleUserLongPress(item)}
          >
            <Ionicons name="information-circle-outline" size={24} color={colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => handleUserPress(item)}
          >
            <Ionicons name="chatbubble-outline" size={24} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>People</Text>
        </View>

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={colors.textSecondary} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search people..."
          placeholderTextColor={colors.placeholder}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {loading && users.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading people...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredUsers}
          renderItem={renderUser}
          keyExtractor={(item) => item._id}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="people-outline" size={64} color={colors.textSecondary} />
              <Text style={styles.emptyText}>No people found</Text>
              <Text style={styles.emptySubtext}>
                {searchQuery ? 'Try a different search' : 'Start searching to find people'}
              </Text>
            </View>
          }
        />
      )}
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
  headerTitle: {
    ...typography.h1,
    color: colors.text,
    fontWeight: 'bold',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.inputBackground,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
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
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.background,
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
  avatarText: {
    ...typography.h3,
    color: colors.white,
    fontWeight: 'bold',
  },
  userInfo: {
    flex: 1,
  },
  name: {
    ...typography.body1,
    color: colors.text,
    fontWeight: '600',
    marginBottom: 4,
    fontSize: 17,
  },
  username: {
    ...typography.body2,
    color: colors.textSecondary,
    fontSize: 15,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  actionButton: {
    padding: spacing.xs,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
    paddingTop: 100,
    paddingHorizontal: spacing.xl,
  },
  emptyText: {
    ...typography.h3,
    color: colors.textSecondary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  emptySubtext: {
    ...typography.body1,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});

export default ContactsScreen;
