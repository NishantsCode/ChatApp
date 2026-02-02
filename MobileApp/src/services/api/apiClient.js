import axios from 'axios';
import { config } from '../../config/env';
import tokenService from '../storage/tokenService';

const apiClient = axios.create({
  baseURL: config.API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
apiClient.interceptors.request.use(
  async (config) => {
    const token = await tokenService.getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
apiClient.interceptors.response.use(
  (response) => {
    return response.data;
  },
  async (error) => {
    if (error.response) {
      // Handle 401 Unauthorized
      if (error.response.status === 401) {
        await tokenService.clearAuth();
      }
      
      return Promise.reject({
        message: error.response.data.message || 'Something went wrong',
        status: error.response.status,
        data: error.response.data,
      });
    } else if (error.request) {
      return Promise.reject({
        message: 'Network error. Please check your connection.',
      });
    } else {
      return Promise.reject({
        message: error.message || 'Something went wrong',
      });
    }
  }
);

export default apiClient;
