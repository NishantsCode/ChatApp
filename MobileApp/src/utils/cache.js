import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Simple in-memory cache with TTL (Time To Live) and size limit
 * Stores data temporarily to avoid redundant API calls
 */
class SimpleCache {
  constructor(ttl = 5 * 60 * 1000, maxSize = 100) { // Default: 5 minutes, 100 items
    this.cache = new Map();
    this.timestamps = new Map();
    this.TTL = ttl;
    this.MAX_SIZE = maxSize;
  }

  /**
   * Store data in cache
   * @param {string} key - Cache key
   * @param {any} value - Data to cache
   */
  set(key, value) {
    // If cache is full and key doesn't exist, remove oldest entry
    if (this.cache.size >= this.MAX_SIZE && !this.cache.has(key)) {
      const oldestKey = this._getOldestKey();
      if (oldestKey) {
        this.cache.delete(oldestKey);
        this.timestamps.delete(oldestKey);
        console.log(`🗑️ Cache full (${this.MAX_SIZE}), removed oldest: ${oldestKey}`);
      }
    }
    
    this.cache.set(key, value);
    this.timestamps.set(key, Date.now());
    console.log(`💾 Cached: ${key} (${this.cache.size}/${this.MAX_SIZE})`);
  }

  /**
   * Get data from cache
   * @param {string} key - Cache key
   * @returns {any|null} Cached data or null if expired/not found
   */
  get(key) {
    const timestamp = this.timestamps.get(key);
    if (!timestamp) {
      console.log(`❌ Cache miss: ${key}`);
      return null;
    }

    // Check if expired
    const age = Date.now() - timestamp;
    if (age > this.TTL) {
      console.log(`⏰ Cache expired: ${key} (age: ${Math.round(age / 1000)}s)`);
      this.cache.delete(key);
      this.timestamps.delete(key);
      return null;
    }

    console.log(`✅ Cache hit: ${key} (age: ${Math.round(age / 1000)}s)`);
    return this.cache.get(key);
  }

  /**
   * Check if key exists and is not expired
   * @param {string} key - Cache key
   * @returns {boolean}
   */
  has(key) {
    return this.get(key) !== null;
  }

  /**
   * Remove specific key from cache
   * @param {string} key - Cache key
   */
  invalidate(key) {
    this.cache.delete(key);
    this.timestamps.delete(key);
    console.log(`🗑️ Cache invalidated: ${key}`);
  }

  /**
   * Clear all cache
   */
  clear() {
    const size = this.cache.size;
    this.cache.clear();
    this.timestamps.clear();
    console.log(`🧹 Cache cleared: ${size} items removed`);
  }

  /**
   * Get cache statistics
   * @returns {object} Cache stats
   */
  getStats() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
      oldestAge: this._getOldestAge(),
    };
  }

  _getOldestAge() {
    let oldest = 0;
    this.timestamps.forEach((timestamp) => {
      const age = Date.now() - timestamp;
      if (age > oldest) oldest = age;
    });
    return Math.round(oldest / 1000); // in seconds
  }

  /**
   * Get the key of the oldest cached item
   * @returns {string|null} Key of oldest item or null if cache is empty
   * @private
   */
  _getOldestKey() {
    let oldestKey = null;
    let oldestTime = Date.now();
    
    this.timestamps.forEach((timestamp, key) => {
      if (timestamp < oldestTime) {
        oldestTime = timestamp;
        oldestKey = key;
      }
    });
    
    return oldestKey;
  }
}

/**
 * Persistent cache with AsyncStorage
 * Extends SimpleCache with persistence across app restarts
 */
class PersistentCache extends SimpleCache {
  constructor(ttl = 5 * 60 * 1000, maxSize = 100, storageKey = 'cache') {
    super(ttl, maxSize);
    this.STORAGE_KEY = `@ChatApp:${storageKey}`;
    this.isLoading = false;
    this.loadPromise = null;
    this.initialized = false;
  }

  /**
   * Initialize cache by loading from AsyncStorage
   * @returns {Promise<void>}
   */
  async initialize() {
    if (this.initialized || this.isLoading) {
      return this.loadPromise;
    }

    this.isLoading = true;
    this.loadPromise = this._loadFromStorage();
    
    try {
      await this.loadPromise;
      this.initialized = true;
    } finally {
      this.isLoading = false;
    }
    
    return this.loadPromise;
  }

  /**
   * Load cache from AsyncStorage
   * @private
   */
  async _loadFromStorage() {
    try {
      const stored = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const { cache, timestamps } = JSON.parse(stored);
        
        // Restore cache and timestamps
        this.cache = new Map(Object.entries(cache || {}));
        this.timestamps = new Map(Object.entries(timestamps || {}));
        
        // Clean up expired entries
        const now = Date.now();
        const expiredKeys = [];
        
        this.timestamps.forEach((timestamp, key) => {
          if (now - timestamp > this.TTL) {
            expiredKeys.push(key);
          }
        });
        
        // Remove expired entries
        expiredKeys.forEach(key => {
          this.cache.delete(key);
          this.timestamps.delete(key);
        });
        
        console.log(`✅ Loaded cache from storage: ${this.cache.size} items (${expiredKeys.length} expired removed)`);
      } else {
        console.log(`📦 No cached data found in storage for ${this.STORAGE_KEY}`);
      }
    } catch (error) {
      console.error(`❌ Error loading cache from storage:`, error);
      // Continue with empty cache on error
      this.cache = new Map();
      this.timestamps = new Map();
    }
  }

  /**
   * Save cache to AsyncStorage
   * @private
   */
  async _saveToStorage() {
    try {
      const data = {
        cache: Object.fromEntries(this.cache),
        timestamps: Object.fromEntries(this.timestamps),
      };
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
      console.log(`💾 Saved cache to storage: ${this.cache.size} items`);
    } catch (error) {
      console.error(`❌ Error saving cache to storage:`, error);
      // Continue without persistence on error
    }
  }

  /**
   * Store data in cache and persist to storage
   * @param {string} key - Cache key
   * @param {any} value - Data to cache
   */
  async set(key, value) {
    // Call parent set method
    super.set(key, value);
    
    // Persist to storage (async, don't wait)
    this._saveToStorage().catch(err => {
      console.error('Failed to persist cache:', err);
    });
  }

  /**
   * Get data from cache (ensures cache is loaded first)
   * @param {string} key - Cache key
   * @returns {Promise<any|null>} Cached data or null if expired/not found
   */
  async getAsync(key) {
    // Ensure cache is loaded
    if (!this.initialized) {
      await this.initialize();
    }
    
    // Use parent get method
    return super.get(key);
  }

  /**
   * Get data from cache synchronously (for backward compatibility)
   * @param {string} key - Cache key
   * @returns {any|null} Cached data or null if expired/not found
   */
  get(key) {
    // If not initialized, return null and initialize in background
    if (!this.initialized && !this.isLoading) {
      this.initialize().catch(err => {
        console.error('Failed to initialize cache:', err);
      });
      return null;
    }
    
    // Use parent get method
    return super.get(key);
  }

  /**
   * Remove specific key from cache and storage
   * @param {string} key - Cache key
   */
  async invalidate(key) {
    // Call parent invalidate method
    super.invalidate(key);
    
    // Persist to storage (async, don't wait)
    this._saveToStorage().catch(err => {
      console.error('Failed to persist cache:', err);
    });
  }

  /**
   * Clear all cache and storage
   */
  async clear() {
    // Call parent clear method
    super.clear();
    
    // Clear from storage
    try {
      await AsyncStorage.removeItem(this.STORAGE_KEY);
      console.log(`🧹 Cleared cache from storage: ${this.STORAGE_KEY}`);
    } catch (error) {
      console.error(`❌ Error clearing cache from storage:`, error);
    }
  }
}

// Create cache instances with persistence
export const messageCache = new PersistentCache(5 * 60 * 1000, 50, 'messages');  // 5 minutes, max 50 conversations
export const chatterCache = new PersistentCache(3 * 60 * 1000, 1, 'chatters');   // 3 minutes, max 1 chatters list
export const userCache = new PersistentCache(10 * 60 * 1000, 100, 'users');      // 10 minutes, max 100 users

// Initialize all caches on app start
Promise.all([
  messageCache.initialize(),
  chatterCache.initialize(),
  userCache.initialize(),
]).then(() => {
  console.log('✅ All caches initialized from storage');
}).catch(err => {
  console.error('❌ Error initializing caches:', err);
});

// Export for debugging
export const getCacheStats = () => ({
  messages: messageCache.getStats(),
  chatters: chatterCache.getStats(),
  users: userCache.getStats(),
});

// Clear all caches (useful for logout)
export const clearAllCaches = async () => {
  await Promise.all([
    messageCache.clear(),
    chatterCache.clear(),
    userCache.clear(),
  ]);
  console.log('🧹 All caches cleared from memory and storage');
};

export { SimpleCache, PersistentCache };
export default PersistentCache;
