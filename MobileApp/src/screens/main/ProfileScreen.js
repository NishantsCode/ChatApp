import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  StatusBar,
  Platform,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../hooks/useAuth';
import { SCREEN_NAMES } from '../../utils/constants';
import { colors } from '../../styles/colors';
import { typography } from '../../styles/typography';
import { spacing } from '../../styles/spacing';

const ProfileScreen = ({ navigation }) => {
  const { user, logout } = useAuth();

  console.log('👤 User data in ProfileScreen:', user);
  console.log('📝 User bio:', user?.bio);

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await logout();
          },
        },
      ]
    );
  };

  const menuItems = [
    {
      icon: 'person-outline',
      title: 'Edit Profile',
      onPress: () => navigation.navigate(SCREEN_NAMES.EDIT_PROFILE),
    },
    {
      icon: 'lock-closed-outline',
      title: 'Update Password',
      onPress: () => navigation.navigate('UpdatePassword'),
    },
    {
      icon: 'settings-outline',
      title: 'Settings',
      onPress: () => navigation.navigate(SCREEN_NAMES.SETTINGS),
    },
    {
      icon: 'help-circle-outline',
      title: 'Help & Support',
      onPress: () => {
        Alert.alert(
          'Not Implemented',
          'Help & Support page is not implemented yet. For assistance, please contact the app administrator.',
          [{ text: 'OK' }]
        );
      },
    },
    {
      icon: 'information-circle-outline',
      title: 'About',
      onPress: () => {
        Alert.alert(
          'About ChatSphere',
          'ChatSphere v1.0.0\n\nA modern real-time chat application.\n\nBuilt with React Native and Expo.',
          [{ text: 'OK' }]
        );
      },
    },
    {
      icon: 'log-out-outline',
      title: 'Logout',
      onPress: handleLogout,
      color: colors.error,
    },
  ];

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.profileSection}>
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
            <TouchableOpacity 
              style={styles.editAvatarButton}
              onPress={() => navigation.navigate(SCREEN_NAMES.EDIT_PROFILE)}
            >
              <Ionicons name="camera" size={20} color={colors.white} />
            </TouchableOpacity>
          </View>
          
          <Text style={styles.name}>{user?.fullname || user?.username}</Text>
          <Text style={styles.email}>@{user?.username}</Text>
          <Text style={styles.bio}>{user?.bio || 'All is Well !!'}</Text>
        </View>

        <View style={styles.menuSection}>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.menuItem,
                index === menuItems.length - 1 && styles.lastMenuItem
              ]}
              onPress={item.onPress}
              activeOpacity={0.7}
            >
              <View style={[styles.iconContainer, item.color && { backgroundColor: item.color + '20' }]}>
                <Ionicons
                  name={item.icon}
                  size={22}
                  color={item.color || colors.primary}
                />
              </View>
              <Text
                style={[
                  styles.menuText,
                  item.color && { color: item.color },
                ]}
              >
                {item.title}
              </Text>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={colors.textSecondary}
              />
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.version}>Version 1.0.0</Text>
      </ScrollView>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + spacing.md : spacing.xl,
  },
  profileSection: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background,
    marginBottom: spacing.md,
  },
  avatarContainer: {
    marginBottom: spacing.md,
    position: 'relative',
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: colors.background,
  },
  editAvatarButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: colors.background,
  },
  avatarText: {
    ...typography.h1,
    color: colors.white,
    fontWeight: 'bold',
  },
  name: {
    ...typography.h2,
    color: colors.text,
    marginBottom: spacing.xs,
    fontWeight: 'bold',
  },
  email: {
    ...typography.body1,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  bio: {
    ...typography.body2,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
    fontStyle: 'italic',
  },
  menuSection: {
    paddingHorizontal: spacing.md,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  lastMenuItem: {
    marginBottom: spacing.sm,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuText: {
    ...typography.body1,
    color: colors.text,
    flex: 1,
    marginLeft: spacing.md,
    fontSize: 16,
    fontWeight: '500',
  },
  version: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    marginVertical: spacing.xl,
  },
});

export default ProfileScreen;
