import { useState } from 'react';
import { Alert } from 'react-native';
import { pickImageFromGallery, takePhoto } from '../utils/imageHelper';
import { requestCameraPermission, requestStoragePermission } from '../utils/permissions';

export const useImagePicker = () => {
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
    try {
      setLoading(true);
      const hasPermission = await requestStoragePermission();
      
      if (!hasPermission) {
        Alert.alert('Permission Denied', 'Storage permission is required');
        return null;
      }

      const image = await pickImageFromGallery();
      setLoading(false);
      return image;
    } catch (error) {
      setLoading(false);
      Alert.alert('Error', 'Failed to pick image');
      return null;
    }
  };

  const captureImage = async () => {
    try {
      setLoading(true);
      const hasPermission = await requestCameraPermission();
      
      if (!hasPermission) {
        Alert.alert('Permission Denied', 'Camera permission is required');
        return null;
      }

      const image = await takePhoto();
      setLoading(false);
      return image;
    } catch (error) {
      setLoading(false);
      Alert.alert('Error', 'Failed to capture image');
      return null;
    }
  };

  const showImageOptions = () => {
    return new Promise((resolve) => {
      Alert.alert(
        'Select Image',
        'Choose an option',
        [
          { 
            text: 'Camera', 
            onPress: async () => {
              const image = await captureImage();
              resolve(image);
            }
          },
          { 
            text: 'Gallery', 
            onPress: async () => {
              const image = await pickImage();
              resolve(image);
            }
          },
          { 
            text: 'Cancel', 
            style: 'cancel',
            onPress: () => resolve(null)
          },
        ],
        { cancelable: true, onDismiss: () => resolve(null) }
      );
    });
  };

  return {
    loading,
    pickImage,
    captureImage,
    showImageOptions,
  };
};
