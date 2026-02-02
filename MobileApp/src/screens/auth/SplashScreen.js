import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../hooks/useAuth';
import { SCREEN_NAMES, STORAGE_KEYS } from '../../utils/constants';
import storageService from '../../services/storage/storageService';
import { colors } from '../../styles/colors';
import { typography } from '../../styles/typography';

const SplashScreen = ({ navigation }) => {
  const { checkAuth } = useAuth();
  const scaleAnim = new Animated.Value(0.8);
  const fadeAnim = new Animated.Value(0);

  useEffect(() => {
    // Animate logo
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();

    const init = async () => {
      try {
        // Check if onboarding is completed
        const onboardingCompleted = await storageService.getItem(
          STORAGE_KEYS.ONBOARDING_COMPLETED
        );

        // Check authentication
        const isAuthenticated = await checkAuth();

        setTimeout(() => {
          if (isAuthenticated) {
            // User is logged in, go to main app
            navigation.replace('Main');
          } else if (onboardingCompleted) {
            // Onboarding done, go to login
            navigation.replace(SCREEN_NAMES.LOGIN);
          } else {
            // First time user, show onboarding
            navigation.replace(SCREEN_NAMES.ONBOARDING);
          }
        }, 2000);
      } catch (error) {
        console.error('Splash error:', error);
        navigation.replace(SCREEN_NAMES.ONBOARDING);
      }
    };

    init();
  }, []);

  return (
    <View style={styles.container}>
      <Animated.View 
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <View style={styles.logoContainer}>
          <LinearGradient
            colors={['#2F80ED', '#1E5FCC']}
            style={styles.logoGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Ionicons name="chatbubbles" size={64} color={colors.white} />
          </LinearGradient>
        </View>
        <Text style={styles.title}>ChatSphere</Text>
        <Text style={styles.subtitle}>Connect. Chat. Share.</Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  content: {
    alignItems: 'center',
  },
  logoContainer: {
    marginBottom: 32,
    shadowColor: '#2F80ED',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 12,
  },
  logoGradient: {
    width: 140,
    height: 140,
    borderRadius: 70,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    ...typography.h1,
    color: colors.text,
    marginBottom: 12,
    fontWeight: '800',
    fontSize: 42,
    letterSpacing: -0.5,
  },
  subtitle: {
    ...typography.body1,
    color: colors.textSecondary,
    fontSize: 16,
    letterSpacing: 0.5,
  },
});

export default SplashScreen;
