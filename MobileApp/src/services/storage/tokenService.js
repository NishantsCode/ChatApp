import storageService from './storageService';
import { STORAGE_KEYS } from '../../utils/constants';

class TokenService {
  async saveToken(token) {
    return await storageService.setItem(STORAGE_KEYS.TOKEN, token);
  }

  async getToken() {
    return await storageService.getItem(STORAGE_KEYS.TOKEN);
  }

  async removeToken() {
    return await storageService.removeItem(STORAGE_KEYS.TOKEN);
  }

  async saveUser(user) {
    return await storageService.setItem(STORAGE_KEYS.USER, user);
  }

  async getUser() {
    return await storageService.getItem(STORAGE_KEYS.USER);
  }

  async removeUser() {
    return await storageService.removeItem(STORAGE_KEYS.USER);
  }

  async clearAuth() {
    await this.removeToken();
    await this.removeUser();
  }
}

export default new TokenService();
