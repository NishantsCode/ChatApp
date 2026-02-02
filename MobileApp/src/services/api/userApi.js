import apiClient from './apiClient';
import { API_ENDPOINTS } from '../../utils/constants';

export const userApi = {
  // Search users
  searchUsers: async (query) => {
    const response = await apiClient.get(`${API_ENDPOINTS.SEARCH_USERS}?search=${query}`);
    return response;
  },

  // Get current chatters (conversation list)
  getCurrentChatters: async () => {
    const response = await apiClient.get(API_ENDPOINTS.GET_CURRENT_CHATTERS);
    return response;
  },

  // Get user profile by ID
  getProfile: async (userId) => {
    const url = API_ENDPOINTS.GET_PROFILE.replace(':id', userId);
    return await apiClient.get(url);
  },

  // Get my profile
  getMyProfile: async () => {
    return await apiClient.get(API_ENDPOINTS.GET_MY_PROFILE);
  },

  // Update profile
  updateProfile: async (userData) => {
    return await apiClient.put(API_ENDPOINTS.UPDATE_PROFILE, userData);
  },

  // Upload profile picture
  uploadProfilePicture: async (formData) => {
    return await apiClient.post(API_ENDPOINTS.UPLOAD_PROFILE_PICTURE, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  // Change password
  changePassword: async (passwordData) => {
    return await apiClient.put(API_ENDPOINTS.CHANGE_PASSWORD, passwordData);
  },

  // Delete account
  deleteAccount: async () => {
    return await apiClient.delete(API_ENDPOINTS.DELETE_ACCOUNT);
  },
};
