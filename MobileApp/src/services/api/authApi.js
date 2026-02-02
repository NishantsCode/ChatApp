import apiClient from './apiClient';
import { API_ENDPOINTS } from '../../utils/constants';

export const authApi = {
  login: async (username, password) => {
    const response = await apiClient.post(API_ENDPOINTS.LOGIN, { username, password });
    return response;
  },

  register: async (userData) => {
    // Backend expects multipart/form-data with profilepic field
    const formData = new FormData();
    formData.append('fullname', userData.fullname);
    formData.append('username', userData.username);
    formData.append('email', userData.email);
    formData.append('password', userData.password);
    formData.append('gender', userData.gender);
    
    // Add profile image if provided
    if (userData.profileImage) {
      const imageUri = userData.profileImage.uri;
      const imageName = imageUri.split('/').pop();
      const imageType = userData.profileImage.type || 'image/jpeg';
      
      formData.append('profilepic', {
        uri: imageUri,
        name: imageName,
        type: imageType,
      });
    }
    
    const response = await apiClient.post(API_ENDPOINTS.REGISTER, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    return response;
  },

  logout: async () => {
    return await apiClient.post(API_ENDPOINTS.LOGOUT);
  },
};
