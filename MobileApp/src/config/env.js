// IMPORTANT: Update these URLs with your deployed backend URL before building APK
// For local development, use your computer's IP address
// For production, use your deployed backend URL (e.g., https://your-backend.onrender.com)

const IS_PRODUCTION = true; // Set to true when building for production

const DEVELOPMENT_CONFIG = {
  API_URL: 'http://192.168.0.101:3000', // Your local IP
  SOCKET_URL: 'http://192.168.0.101:3000',
};

const PRODUCTION_CONFIG = {
  API_URL: 'https://chatapp-vz85.onrender.com/', // TODO: Update with your actual deployed URL
  SOCKET_URL: 'https://chatapp-vz85.onrender.com/', // TODO: Update with your actual deployed URL
};

export const config = IS_PRODUCTION ? PRODUCTION_CONFIG : DEVELOPMENT_CONFIG;
