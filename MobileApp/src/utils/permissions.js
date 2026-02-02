import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';

export const requestCameraPermission = async () => {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  return status === 'granted';
};

export const requestStoragePermission = async () => {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  return status === 'granted';
};

export const showPermissionAlert = (permissionType) => {
  Alert.alert(
    'Permission Required',
    `Please grant ${permissionType} permission to use this feature`,
    [{ text: 'OK' }]
  );
};
