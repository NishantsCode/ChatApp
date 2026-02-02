import { Audio } from 'expo-av';

class NotificationSoundService {
  constructor() {
    this.sendSound = null;
    this.receiveSound = null;
    this.isEnabled = true;
  }

  async initialize() {
    try {
      // Set audio mode
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
      });

      // For now, we'll use system sounds
      // You can add custom sound files later in assets/sounds/
      console.log('🔊 Notification sound service initialized');
    } catch (error) {
      console.error('Failed to initialize notification sounds:', error);
    }
  }

  async playSendSound() {
    if (!this.isEnabled) return;
    
    try {
      // Create a simple beep sound for sending
      const { sound } = await Audio.Sound.createAsync(
        { uri: 'https://assets.mixkit.co/active_storage/sfx/2354/2354-preview.mp3' },
        { shouldPlay: true, volume: 0.5 }
      );
      
      // Unload sound after playing
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.didJustFinish) {
          sound.unloadAsync();
        }
      });
    } catch (error) {
      console.error('Failed to play send sound:', error);
    }
  }

  async playReceiveSound() {
    if (!this.isEnabled) return;
    
    try {
      // Create a notification sound for receiving
      const { sound } = await Audio.Sound.createAsync(
        { uri: 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3' },
        { shouldPlay: true, volume: 0.7 }
      );
      
      // Unload sound after playing
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.didJustFinish) {
          sound.unloadAsync();
        }
      });
    } catch (error) {
      console.error('Failed to play receive sound:', error);
    }
  }

  setEnabled(enabled) {
    this.isEnabled = enabled;
  }

  isNotificationEnabled() {
    return this.isEnabled;
  }
}

export default new NotificationSoundService();
