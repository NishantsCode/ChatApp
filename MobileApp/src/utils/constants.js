export const STORAGE_KEYS = {
  TOKEN: '@auth_token',
  USER: '@user_data',
  ONBOARDING_COMPLETED: '@onboarding_completed',
};

export const API_ENDPOINTS = {
  // Auth - matches Backend/Routes/authUser.js
  LOGIN: '/api/auth/login',
  REGISTER: '/api/auth/register',
  LOGOUT: '/api/auth/logout',
  
  // Users - matches Backend/Routes/userRoutes.js
  SEARCH_USERS: '/api/user/search',
  GET_CURRENT_CHATTERS: '/api/user/currentchatters',
  
  // Profile - matches Backend/Routes/profileRoutes.js
  GET_MY_PROFILE: '/api/profile/myprofile',
  GET_PROFILE: '/api/profile/:id',
  UPDATE_PROFILE: '/api/profile/myprofile/update',
  UPLOAD_PROFILE_PICTURE: '/api/profile/myprofile/upload-picture',
  CHANGE_PASSWORD: '/api/profile/myprofile/update/password',
  DELETE_ACCOUNT: '/api/profile/myprofile/deleteprofile',
  
  // Messages - matches Backend/Routes/messageRoute.js
  GET_MESSAGES: '/api/message/:id',
  SEND_MESSAGE: '/api/message/send/:id',
};

export const SCREEN_NAMES = {
  // Auth
  SPLASH: 'Splash',
  ONBOARDING: 'Onboarding',
  LOGIN: 'Login',
  REGISTER: 'Register',
  FORGOT_PASSWORD: 'ForgotPassword',
  
  // Main
  HOME: 'Home',
  CHAT: 'Chat',
  CONTACTS: 'Contacts',
  PROFILE: 'Profile',
  EDIT_PROFILE: 'EditProfile',
  SETTINGS: 'Settings',
  USER_PROFILE: 'UserProfile',
};

export const SOCKET_EVENTS = {
  CONNECT: 'connect',
  DISCONNECT: 'disconnect',
  NEW_MESSAGE: 'newMessage',
  SEND_TEXT_MESSAGE: 'sendTextMessage',
  GET_ONLINE_USERS: 'getOnlineUsers',
  MARK_AS_DELIVERED: 'markAsDelivered',
  MARK_AS_READ: 'markAsRead',
  MESSAGE_DELIVERED: 'messageDelivered',
  MESSAGE_READ: 'messageRead',
  MESSAGE_DELETED: 'messageDeleted',
  TYPING: 'typing',
  STOP_TYPING: 'stopTyping',
};
