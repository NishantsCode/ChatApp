import React, { createContext, useReducer, useCallback } from 'react';
import { authReducer, initialAuthState } from './authReducer';
import { authApi } from '../services/api/authApi';
import tokenService from '../services/storage/tokenService';
import socketService from '../services/socket/socketService';

// Create Context
export const AuthContext = createContext();

// Provider Component
export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialAuthState);

  // Login function - preserves all Redux functionality
  const login = useCallback(async (username, password) => {
    try {
      dispatch({ type: 'LOGIN_START' });
      
      const response = await authApi.login(username, password);
      
      if (!response.token) {
        throw new Error('No token received from server');
      }
      
      await tokenService.saveToken(response.token);
      await tokenService.saveUser(response);
      
      dispatch({ 
        type: 'LOGIN_SUCCESS', 
        payload: { user: response, token: response.token } 
      });
      
      await socketService.connect(response._id);
      
      return { success: true };
    } catch (error) {
      dispatch({ type: 'LOGIN_FAILURE', payload: error.message });
      return { success: false, error: error.message };
    }
  }, []);

  // Register function - preserves all Redux functionality
  const register = useCallback(async (userData) => {
    try {
      dispatch({ type: 'LOGIN_START' });
      
      const response = await authApi.register(userData);
      
      // Backend returns user data directly with token, not nested in user object
      await tokenService.saveToken(response.token);
      await tokenService.saveUser(response);
      
      dispatch({ 
        type: 'LOGIN_SUCCESS', 
        payload: { user: response, token: response.token } 
      });
      
      // Connect socket after registration
      await socketService.connect(response._id);
      
      return { success: true };
    } catch (error) {
      dispatch({ type: 'LOGIN_FAILURE', payload: error.message });
      return { success: false, error: error.message };
    }
  }, []);

  // Logout function - preserves all Redux functionality
  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      await tokenService.clearAuth();
      socketService.disconnect();
      dispatch({ type: 'LOGOUT' });
    }
  }, []);

  // Check auth function - preserves all Redux functionality
  const checkAuth = useCallback(async () => {
    try {
      const token = await tokenService.getToken();
      const user = await tokenService.getUser();
      
      if (token && user) {
        dispatch({ 
          type: 'LOGIN_SUCCESS', 
          payload: { user, token } 
        });
        await socketService.connect(user._id);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Check auth error:', error);
      return false;
    }
  }, []);

  // Update profile function - preserves all Redux functionality
  const updateProfile = useCallback(async (userData) => {
    try {
      dispatch({ type: 'UPDATE_PROFILE', payload: userData });
      
      const user = await tokenService.getUser();
      const updatedUser = { ...user, ...userData };
      await tokenService.saveUser(updatedUser);
      
      return { success: true };
    } catch (error) {
      console.error('Update profile error:', error);
      return { success: false, error: error.message };
    }
  }, []);

  // Clear error function - preserves all Redux functionality
  const clearError = useCallback(() => {
    dispatch({ type: 'CLEAR_ERROR' });
  }, []);

  // Context value - matches Redux exactly
  const value = {
    // State
    user: state.user,
    token: state.token,
    isAuthenticated: state.isAuthenticated,
    loading: state.loading,
    error: state.error,
    
    // Actions
    login,
    register,
    logout,
    checkAuth,
    updateProfile,
    clearError,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
