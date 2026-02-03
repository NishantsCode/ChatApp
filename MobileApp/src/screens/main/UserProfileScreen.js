import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  StatusBar,
  Platform,
  Image,
  TouchableOpacity,
  Dimensions,
  FlatList,
  Modal,
  Linking,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Video } from 'expo-av';
import { userApi } from '../../services/api/userApi';
import { messageApi } from '../../services/api/messageApi';
import socketService from '../../services/socket/socketService';
import { SCREEN_NAMES } from '../../utils/constants';
import { colors } from '../../styles/colors';
import { typography } from '../../styles/typography';
import { spacing } from '../../styles/spacing';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const UserProfileScreen = ({ route, navigation }) => {
  const { userId } = route.params;
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [mediaFiles, setMediaFiles] = useState([]);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [showAllMedia, setShowAllMedia] = useState(false);
  const [mediaViewerVisible, setMediaViewerVisible] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState(null);
  const videoRef = useRef(null);

  useEffect(() => {
    // Set full screen with custom header
    navigation.setOptions({
      headerShown: false,
    });

    loadUserProfile();
    loadMediaFiles();
    
    // Get current online users
    const currentOnlineUsers = socketService.getCurrentOnlineUsers();
    setOnlineUsers(currentOnlineUsers);

    // Listen for online users updates
    const cleanupOnlineUsers = socketService.onOnlineUsers((userIds) => {
      setOnlineUsers(userIds);
    });

    return () => {
      cleanupOnlineUsers();
    };
  }, [userId]);

  const loadUserProfile = async () => {
    try {
      setLoading(true);
      const response = await userApi.getProfile(userId);
      setUser(response);
    } catch (error) {
      console.error('❌ Error loading user profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMediaFiles = async () => {
    try {
      setLoadingMedia(true);
      const messages = await messageApi.getMessages(userId);
      
      // Filter messages that have media files (images, videos, documents)
      const mediaMessages = messages.filter(msg => msg.fileUrl && msg.fileType);
      
      // Extract media files with their types
      const media = mediaMessages.map(msg => ({
        id: msg._id,
        url: msg.fileUrl,
        type: msg.fileType,
        fileName: msg.fileName,
        createdAt: msg.createdAt,
      }));
      
      setMediaFiles(media);
      console.log('📸 Loaded media files:', media.length);
    } catch (error) {
      console.error('❌ Error loading media:', error);
    } finally {
      setLoadingMedia(false);
    }
  };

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

  const handleDownloadMedia = async () => {
    if (!selectedMedia?.url) return;
    
    try {
      const supported = await Linking.canOpenURL(selectedMedia.url);
      if (supported) {
        await Linking.openURL(selectedMedia.url);
      } else {
        console.log('Cannot open this file');
      }
    } catch (error) {
      console.error('Error opening file:', error);
    }
  };

  const renderMediaItem = (media, index) => (
    <TouchableOpacity
      key={media.id}
      style={styles.mediaItem}
      onPress={() => openMediaViewer(media)}
    >
      {media.type === 'image' ? (
        <Image
          source={{ uri: media.url }}
          style={styles.mediaThumbnail}
          resizeMode="cover"
        />
      ) : media.type === 'video' ? (
        <View style={styles.mediaThumbnail}>
          <Image
            source={{ uri: media.url }}
            style={styles.mediaThumbnail}
            resizeMode="cover"
          />
          <View style={styles.videoOverlay}>
            <Ionicons name="play-circle" size={32} color={colors.white} />
          </View>
        </View>
      ) : media.type === 'pdf' ? (
        <View style={[styles.mediaThumbnail, styles.documentThumbnail]}>
          <Ionicons name="document-text" size={32} color={colors.primary} />
          <Text style={styles.documentLabel} numberOfLines={1}>PDF</Text>
        </View>
      ) : (
        <View style={[styles.mediaThumbnail, styles.documentThumbnail]}>
          <Ionicons name="document" size={32} color={colors.primary} />
          <Text style={styles.documentLabel} numberOfLines={1}>DOC</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" backgroundColor={colors.background} />
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" backgroundColor={colors.background} />
        <Ionicons name="person-circle-outline" size={80} color={colors.textSecondary} />
        <Text style={styles.errorText}>User not found</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isOnline = onlineUsers.includes(userId);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header Banner with gradient */}
        <View style={styles.headerBanner}>
          <View style={styles.headerOverlay} />
          
          {/* Back Button */}
          <TouchableOpacity
            style={styles.headerBackButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color={colors.white} />
          </TouchableOpacity>

          {/* More Options */}
          <TouchableOpacity
            style={styles.headerMoreButton}
            onPress={() => console.log('More options')}
          >
            <Ionicons name="ellipsis-vertical" size={24} color={colors.white} />
          </TouchableOpacity>
        </View>

        {/* Profile Content - overlaps banner */}
        <View style={styles.profileContent}>
          {/* Avatar - positioned to overlap banner */}
          <View style={styles.avatarSection}>
            <View style={styles.avatarContainer}>
              {user?.profilepic ? (
                <Image
                  source={{ uri: user.profilepic }}
                  style={styles.avatar}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {user?.fullname?.charAt(0).toUpperCase() || user?.username?.charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
              {/* Online Status Indicator */}
              <View style={[
                styles.onlineIndicator,
                isOnline ? styles.online : styles.offline
              ]} />
            </View>
          </View>

          {/* User Info */}
          <View style={styles.userInfoSection}>
            <Text style={styles.name}>{user?.fullname || user?.username}</Text>
            <Text style={styles.username}>@{user?.username}</Text>
            
            {/* Online Status Badge */}
            <View style={[styles.statusBadge, isOnline && styles.statusBadgeOnline]}>
              <View style={[styles.statusDot, isOnline && styles.statusDotOnline]} />
              <Text style={[styles.statusText, isOnline && styles.statusTextOnline]}>
                {isOnline ? 'Active now' : 'Offline'}
              </Text>
            </View>

            {user?.bio && (
              <View style={styles.bioContainer}>
                <Text style={styles.bio}>{user.bio}</Text>
              </View>
            )}
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={styles.primaryActionButton}
              onPress={() => {
                navigation.navigate(SCREEN_NAMES.CHAT, { user });
              }}
            >
              <Ionicons name="chatbubble" size={20} color={colors.white} />
              <Text style={styles.primaryActionText}>Message</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryActionButton}
              onPress={() => {
                Alert.alert(
                  'Not Implemented',
                  'Voice calling feature is not implemented yet. This feature will be available in a future update.',
                  [{ text: 'OK' }]
                );
              }}
            >
              <Ionicons name="call" size={20} color={colors.primary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryActionButton}
              onPress={() => {
                Alert.alert(
                  'Not Implemented',
                  'Video calling feature is not implemented yet. This feature will be available in a future update.',
                  [{ text: 'OK' }]
                );
              }}
            >
              <Ionicons name="videocam" size={20} color={colors.primary} />
            </TouchableOpacity>
          </View>

          {/* Info Section */}
          <View style={styles.infoSection}>
            <Text style={styles.sectionTitle}>About</Text>
            
            {user?.email && (
              <View style={styles.infoItem}>
                <View style={styles.infoIconContainer}>
                  <Ionicons name="mail" size={20} color={colors.primary} />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Email</Text>
                  <Text style={styles.infoValue}>{user.email}</Text>
                </View>
              </View>
            )}

            <View style={styles.infoItem}>
              <View style={styles.infoIconContainer}>
                <Ionicons name="at" size={20} color={colors.primary} />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Username</Text>
                <Text style={styles.infoValue}>@{user.username}</Text>
              </View>
            </View>

            <View style={styles.infoItem}>
              <View style={styles.infoIconContainer}>
                <Ionicons name="person" size={20} color={colors.primary} />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Full Name</Text>
                <Text style={styles.infoValue}>{user.fullname || 'Not set'}</Text>
              </View>
            </View>
          </View>

          {/* Media Section */}
          <View style={styles.mediaSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Media, Links & Docs</Text>
              {mediaFiles.length > 0 && (
                <TouchableOpacity onPress={() => setShowAllMedia(true)}>
                  <Text style={styles.seeAllText}>See All ({mediaFiles.length})</Text>
                </TouchableOpacity>
              )}
            </View>
            
            {loadingMedia ? (
              <View style={styles.mediaLoading}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.mediaLoadingText}>Loading media...</Text>
              </View>
            ) : mediaFiles.length > 0 ? (
              <View style={styles.mediaGrid}>
                {mediaFiles.slice(0, 6).map((media, index) => renderMediaItem(media, index))}
                {mediaFiles.length > 6 && (
                  <TouchableOpacity 
                    style={styles.mediaItem}
                    onPress={() => setShowAllMedia(true)}
                  >
                    <View style={[styles.mediaThumbnail, styles.moreMediaOverlay]}>
                      <Text style={styles.moreMediaText}>+{mediaFiles.length - 6}</Text>
                      <Text style={styles.moreMediaSubtext}>See All</Text>
                    </View>
                  </TouchableOpacity>
                )}
              </View>
            ) : (
              <View style={styles.mediaPlaceholder}>
                <Ionicons name="images-outline" size={40} color={colors.textSecondary} />
                <Text style={styles.mediaPlaceholderText}>No media yet</Text>
              </View>
            )}
          </View>

          {/* Danger Zone */}
          <View style={styles.dangerSection}>
            <TouchableOpacity 
              style={styles.dangerButton}
              onPress={() => {
                Alert.alert(
                  'Not Implemented',
                  'Block user feature is not implemented yet. This feature will be available in a future update.',
                  [{ text: 'OK' }]
                );
              }}
            >
              <Ionicons name="ban-outline" size={20} color={colors.error} />
              <Text style={styles.dangerButtonText}>Block User</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.dangerButton}
              onPress={() => {
                Alert.alert(
                  'Not Implemented',
                  'Report user feature is not implemented yet. This feature will be available in a future update.',
                  [{ text: 'OK' }]
                );
              }}
            >
              <Ionicons name="flag-outline" size={20} color={colors.error} />
              <Text style={styles.dangerButtonText}>Report User</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.bottomSpacer} />
        </View>
      </ScrollView>

      {/* See All Media Modal */}
      <Modal
        visible={showAllMedia}
        animationType="slide"
        onRequestClose={() => setShowAllMedia(false)}
      >
        <View style={styles.modalContainer}>
          <StatusBar barStyle="light-content" backgroundColor={colors.background} />
          
          {/* Modal Header */}
          <View style={styles.modalHeader}>
            <TouchableOpacity
              style={styles.modalBackButton}
              onPress={() => setShowAllMedia(false)}
            >
              <Ionicons name="arrow-back" size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>All Media ({mediaFiles.length})</Text>
            <View style={{ width: 40 }} />
          </View>

          {/* Media Grid */}
          <FlatList
            data={mediaFiles}
            numColumns={3}
            keyExtractor={(item) => item.id}
            renderItem={({ item, index }) => renderMediaItem(item, index)}
            contentContainerStyle={styles.allMediaGrid}
            showsVerticalScrollIndicator={false}
          />
        </View>
      </Modal>

      {/* Media Viewer Modal */}
      <Modal
        visible={mediaViewerVisible}
        animationType="fade"
        onRequestClose={closeMediaViewer}
        transparent={false}
      >
        <View style={styles.mediaViewerContainer}>
          <StatusBar barStyle="light-content" backgroundColor="#000" />
          
          {/* Viewer Header */}
          <View style={styles.viewerHeader}>
            <TouchableOpacity
              style={styles.viewerCloseButton}
              onPress={closeMediaViewer}
            >
              <Ionicons name="close" size={28} color={colors.white} />
            </TouchableOpacity>
            
            <View style={styles.viewerHeaderInfo}>
              <Text style={styles.viewerFileName} numberOfLines={1}>
                {selectedMedia?.fileName || 'Media'}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.viewerDownloadButton}
              onPress={handleDownloadMedia}
            >
              <Ionicons name="download-outline" size={24} color={colors.white} />
            </TouchableOpacity>
          </View>

          {/* Media Content */}
          <View style={styles.viewerContent}>
            {selectedMedia?.type === 'image' && (
              <Image
                source={{ uri: selectedMedia.url }}
                style={styles.fullScreenImage}
                resizeMode="contain"
              />
            )}
            
            {selectedMedia?.type === 'video' && (
              <Video
                ref={videoRef}
                source={{ uri: selectedMedia.url }}
                style={styles.fullScreenVideo}
                useNativeControls
                resizeMode="contain"
                shouldPlay
              />
            )}

            {(selectedMedia?.type === 'pdf' || selectedMedia?.type === 'document' || selectedMedia?.type === 'audio') && (
              <View style={styles.documentViewer}>
                <Ionicons 
                  name={selectedMedia.type === 'pdf' ? 'document-text' : selectedMedia.type === 'audio' ? 'musical-notes' : 'document'} 
                  size={80} 
                  color={colors.white} 
                />
                <Text style={styles.documentViewerName}>{selectedMedia.fileName}</Text>
                <TouchableOpacity
                  style={styles.openDocumentButton}
                  onPress={handleDownloadMedia}
                >
                  <Ionicons name="open-outline" size={20} color={colors.white} />
                  <Text style={styles.openDocumentText}>Open File</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
    gap: spacing.md,
  },
  errorText: {
    ...typography.h3,
    color: colors.textSecondary,
    marginTop: spacing.md,
  },
  backButton: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: 8,
  },
  backButtonText: {
    ...typography.button,
    color: colors.white,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  headerBanner: {
    height: 200,
    backgroundColor: colors.primary,
    position: 'relative',
  },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  headerBackButton: {
    position: 'absolute',
    top: Platform.OS === 'android' ? StatusBar.currentHeight + 10 : 50,
    left: spacing.md,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  headerMoreButton: {
    position: 'absolute',
    top: Platform.OS === 'android' ? StatusBar.currentHeight + 10 : 50,
    right: spacing.md,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  profileContent: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -30,
    paddingTop: 0,
  },
  avatarSection: {
    alignItems: 'center',
    marginTop: -70, // Pull avatar up to overlap banner
    marginBottom: spacing.md,
  },
  avatarContainer: {
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 12,
  },
  avatar: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 6,
    borderColor: colors.background,
  },
  avatarText: {
    fontSize: 56,
    color: colors.white,
    fontWeight: 'bold',
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 5,
    borderColor: colors.background,
  },
  online: {
    backgroundColor: '#4CAF50',
  },
  offline: {
    backgroundColor: colors.textSecondary,
  },
  userInfoSection: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  name: {
    ...typography.h1,
    color: colors.text,
    marginBottom: spacing.xs,
    fontWeight: 'bold',
    fontSize: 28,
  },
  username: {
    ...typography.h3,
    color: colors.textSecondary,
    marginBottom: spacing.md,
    fontSize: 16,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 20,
    backgroundColor: colors.surface,
    marginBottom: spacing.md,
  },
  statusBadgeOnline: {
    backgroundColor: '#E8F5E9',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.textSecondary,
    marginRight: spacing.xs,
  },
  statusDotOnline: {
    backgroundColor: '#4CAF50',
  },
  statusText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  statusTextOnline: {
    color: '#2E7D32',
  },
  bioContainer: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  bio: {
    ...typography.body1,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    fontStyle: 'italic',
  },
  actionButtons: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
    gap: spacing.md,
  },
  primaryActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: 12,
    gap: spacing.sm,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryActionText: {
    ...typography.button,
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryActionButton: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoSection: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
    fontWeight: 'bold',
    marginBottom: spacing.md,
    fontSize: 18,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 2,
    fontSize: 12,
  },
  infoValue: {
    ...typography.body1,
    color: colors.text,
    fontWeight: '500',
    fontSize: 15,
  },
  mediaSection: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  seeAllText: {
    ...typography.body2,
    color: colors.primary,
    fontWeight: '600',
  },
  mediaLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: 12,
    gap: spacing.sm,
  },
  mediaLoadingText: {
    ...typography.body2,
    color: colors.textSecondary,
  },
  mediaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  mediaItem: {
    width: (SCREEN_WIDTH - spacing.lg * 2 - spacing.xs * 2) / 3,
    aspectRatio: 1,
    borderRadius: 8,
    overflow: 'hidden',
  },
  mediaThumbnail: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.surface,
  },
  videoOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  documentThumbnail: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.primary + '15',
    borderWidth: 1,
    borderColor: colors.border,
  },
  documentLabel: {
    ...typography.caption,
    color: colors.primary,
    marginTop: spacing.xs,
    fontWeight: '600',
  },
  moreMediaOverlay: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  moreMediaText: {
    ...typography.h2,
    color: colors.white,
    fontWeight: 'bold',
  },
  moreMediaSubtext: {
    ...typography.caption,
    color: colors.white,
    marginTop: spacing.xs,
  },
  mediaPlaceholder: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  mediaPlaceholderText: {
    ...typography.body2,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + spacing.md : spacing.xl,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalBackButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    ...typography.h3,
    color: colors.text,
    fontWeight: 'bold',
  },
  allMediaGrid: {
    padding: spacing.xs,
  },
  // Media Viewer Styles
  mediaViewerContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  viewerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + spacing.md : spacing.xl,
    backgroundColor: 'rgba(0,0,0,0.9)',
  },
  viewerCloseButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewerHeaderInfo: {
    flex: 1,
    marginHorizontal: spacing.md,
  },
  viewerFileName: {
    ...typography.body1,
    color: colors.white,
    fontWeight: '500',
  },
  viewerDownloadButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
  fullScreenVideo: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.7,
  },
  documentViewer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  documentViewerName: {
    ...typography.h3,
    color: colors.white,
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
    textAlign: 'center',
  },
  openDocumentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: 12,
    gap: spacing.sm,
  },
  openDocumentText: {
    ...typography.button,
    color: colors.white,
  },
  dangerSection: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  dangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.error + '30',
    gap: spacing.md,
  },
  dangerButtonText: {
    ...typography.body1,
    color: colors.error,
    fontWeight: '500',
  },
  bottomSpacer: {
    height: spacing.xl,
  },
});

export default UserProfileScreen;
