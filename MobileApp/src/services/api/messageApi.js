import apiClient from './apiClient';
import { API_ENDPOINTS } from '../../utils/constants';

export const messageApi = {
  // Get messages with a user
  getMessages: async (userId) => {
    const url = API_ENDPOINTS.GET_MESSAGES.replace(':id', userId);
    const response = await apiClient.get(url);
    return response;
  },

  // Send text message
  sendMessage: async (userId, message) => {
    const url = API_ENDPOINTS.SEND_MESSAGE.replace(':id', userId);
    const response = await apiClient.post(url, { message });
    return response;
  },

  // Send message with file
  sendMessageWithFile: async (userId, formData) => {
    const url = API_ENDPOINTS.SEND_MESSAGE.replace(':id', userId);
    const response = await apiClient.post(url, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response;
  },

  // Delete message
  deleteMessage: async (messageId) => {
    const response = await apiClient.delete(`/api/message/${messageId}`);
    return response;
  },
};
