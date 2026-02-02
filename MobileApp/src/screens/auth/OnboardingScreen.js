import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SCREEN_NAMES, STORAGE_KEYS } from '../../utils/constants';
import storageService from '../../services/storage/storageService';
import { colors } from '../../styles/colors';
import { typography } from '../../styles/typography';
import { spacing } from '../../styles/spacing';

const { width } = Dimensions.get('window');

const slides = [
  {
    id: '1',
    title: 'Connect Instantly',
    description: 'Send messages, photos, and videos to friends and family in real-time',
    emoji: '💬',
    icon: 'paper-plane',
    color: '#2F80ED',
    gradient: ['#2F80ED', '#1E5FCC'],
  },
  {
    id: '2',
    title: 'Secure & Private',
    description: 'Your conversations are protected with end-to-end encryption for privacy',
    emoji: '🔒',
    icon: 'shield-checkmark',
    color: '#27AE60',
    gradient: ['#27AE60', '#1E8449'],
  },
  {
    id: '3',
    title: 'Rich Media Sharing',
    description: 'Share photos, videos, and documents with friends instantly and easily',
    emoji: '📱',
    icon: 'share-social',
    color: '#9B51E0',
    gradient: ['#9B51E0', '#7B3BB0'],
  },
  {
    id: '4',
    title: 'Stay Connected',
    description: 'See when friends are online and get notifications for every message',
    emoji: '🌐',
    icon: 'notifications',
    color: '#F2994A',
    gradient: ['#F2994A', '#D97A2A'],
  },
];

const OnboardingScreen = ({ navigation }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef(null);

  const handleNext = () => {
    if (currentIndex < slides.length - 1) {
      flatListRef.current?.scrollToIndex({
        index: currentIndex + 1,
        animated: true,
      });
    } else {
      handleGetStarted();
    }
  };

  const handleSkip = () => {
    handleGetStarted();
  };

  const handleGetStarted = async () => {
    await storageService.setItem(STORAGE_KEYS.ONBOARDING_COMPLETED, true);
    navigation.replace(SCREEN_NAMES.LOGIN);
  };

  const renderItem = ({ item }) => (
    <View style={styles.slide}>
      {/* Icon with gradient background */}
      <View style={styles.iconWrapper}>
        <LinearGradient
          colors={item.gradient}
          style={styles.iconGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Ionicons name={item.icon} size={64} color={colors.white} />
        </LinearGradient>
      </View>
      
      {/* Text Content */}
      <View style={styles.textContainer}>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.description}>{item.description}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
        <Text style={styles.skipText}>Skip</Text>
      </TouchableOpacity>

      <FlatList
        ref={flatListRef}
        data={slides}
        renderItem={renderItem}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(event) => {
          const index = Math.round(event.nativeEvent.contentOffset.x / width);
          setCurrentIndex(index);
        }}
      />

      <View style={styles.footer}>
        <View style={styles.pagination}>
          {slides.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                index === currentIndex && styles.activeDot,
              ]}
            />
          ))}
        </View>

        <TouchableOpacity style={styles.button} onPress={handleNext}>
          <Text style={styles.buttonText}>
            {currentIndex === slides.length - 1 ? 'Get Started' : 'Next'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  skipButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  skipText: {
    ...typography.body1,
    color: colors.textSecondary,
    fontSize: 16,
    fontWeight: '500',
  },
  slide: {
    width,
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingTop: 60,
  },
  iconWrapper: {
    width: 130,
    height: 130,
    borderRadius: 65,
    marginBottom: 60,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 10,
  },
  iconGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 65,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 340,
  },
  title: {
    ...typography.h1,
    color: colors.text,
    textAlign: 'center',
    marginBottom: 18,
    fontWeight: 'bold',
    fontSize: 30,
    letterSpacing: 0.3,
  },
  description: {
    ...typography.body1,
    textAlign: 'center',
    color: colors.textSecondary,
    lineHeight: 24,
    fontSize: 16,
    maxWidth: 280,
    flexWrap: 'wrap',
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.surface,
    marginHorizontal: 4,
  },
  activeDot: {
    backgroundColor: colors.primary,
    width: 32,
  },
  button: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md + 6,
    borderRadius: 14,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  buttonText: {
    ...typography.button,
    color: colors.white,
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
});

export default OnboardingScreen;
