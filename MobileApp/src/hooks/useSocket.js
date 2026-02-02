import { useEffect } from 'react';
import { useAuth } from './useAuth';
import socketService from '../services/socket/socketService';

export const useSocket = () => {
  const { user, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated && user?._id) {
      socketService.connect(user._id);

      return () => {
        socketService.disconnect();
      };
    }
  }, [isAuthenticated, user?._id]);

  return socketService;
};
