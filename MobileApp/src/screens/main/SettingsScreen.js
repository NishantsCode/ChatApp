import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../hooks/useAuth';
import { userApi } from '../../services/api/userApi';
import notificationSound from '../../services/sound/notificationSound';
import { colors } from '../../styles/colors';
import { typography } from '../../styles/typography';
import { spacing } from '../../styles/spacing';

const SettingsScreen = () => {
  const { logout } = useAuth();
  const [notifications, setNotifications] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [vibrationEnabled, setVibrationEnabled] = useState(true);

  // Load sound preference on mount
  useEffect(() => {
    loadSoundPreference();
  }, []);

  const loadSoundPreference = async () => {
    try {
      const saved = await AsyncStorage.getItem('soundEnabled');
      if (saved !== null) {
        const enabled = JSON.parse(saved);
        setSoundEnabled(enabled);
        notificationSound.setEnabled(enabled);
      }
    } catch (error) {
      console.error('Failed to load sound preference:', error);
    }
  };

  const handleSoundToggle = async (value) => {
    setSoundEnabled(value);
    notificationSound.setEnabled(value);
    try {
      await AsyncStorage.setItem('soundEnabled', JSON.stringify(value));
    } catch (error) {
      console.error('Failed to save sound preference:', error);
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await userApi.deleteAccount();
              Alert.alert('Success', 'Your account has been deleted', [
                { text: 'OK', onPress: async () => await logout() },
              ]);
            } catch (error) {
              Alert.alert('Error', error.message || 'Failed to delete account');
            }
          },
        },
      ]
    );
  };

  const settingsSections = [
    {
      title: 'Notifications',
      items: [
        {
          icon: 'notifications-outline',
          title: 'Push Notifications',
          type: 'switch',
          value: notifications,
          onValueChange: setNotifications,
        },
        {
          icon: 'volume-high-outline',
          title: 'Sound',
          type: 'switch',
          value: soundEnabled,
          onValueChange: handleSoundToggle,
        },
        {
          icon: 'phone-portrait-outline',
          title: 'Vibration',
          type: 'switch',
          value: vibrationEnabled,
          onValueChange: setVibrationEnabled,
        },
      ],
    },
    {
      title: 'Privacy',
      items: [
        {
          icon: 'lock-closed-outline',
          title: 'Privacy Policy',
          type: 'link',
          onPress: () => {
            Alert.alert(
              'Not Implemented',
              'Privacy Policy page is not implemented yet. This feature will be available in a future update.',
              [{ text: 'OK' }]
            );
          },
        },
        {
          icon: 'document-text-outline',
          title: 'Terms of Service',
          type: 'link',
          onPress: () => {
            Alert.alert(
              'Not Implemented',
              'Terms of Service page is not implemented yet. This feature will be available in a future update.',
              [{ text: 'OK' }]
            );
          },
        },
      ],
    },
    {
      title: 'Account',
      items: [
        {
          icon: 'trash-outline',
          title: 'Delete Account',
          type: 'link',
          onPress: handleDeleteAccount,
          color: colors.error,
        },
      ],
    },
  ];

  return (
    <ScrollView style={styles.container}>
      {settingsSections.map((section, sectionIndex) => (
        <View key={sectionIndex} style={styles.section}>
          <Text style={styles.sectionTitle}>{section.title}</Text>
          {section.items.map((item, itemIndex) => (
            <View key={itemIndex} style={styles.settingItem}>
              <Ionicons 
                name={item.icon} 
                size={24} 
                color={item.color || colors.text} 
              />
              <Text 
                style={[
                  styles.settingText,
                  item.color && { color: item.color }
                ]}
              >
                {item.title}
              </Text>
              {item.type === 'switch' ? (
                <Switch
                  value={item.value}
                  onValueChange={item.onValueChange}
                  trackColor={{
                    false: colors.border,
                    true: colors.primary,
                  }}
                />
              ) : (
                <TouchableOpacity onPress={item.onPress}>
                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>
              )}
            </View>
          ))}
        </View>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  section: {
    marginTop: spacing.lg,
  },
  sectionTitle: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textSecondary,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  settingText: {
    ...typography.body1,
    flex: 1,
    marginLeft: spacing.md,
    color: colors.text,
  },
});

export default SettingsScreen;
