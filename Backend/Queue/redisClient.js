import Redis from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

// Redis connection configuration
const redisConfig = {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    db: parseInt(process.env.REDIS_DB) || 0,
    retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
    },
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
    lazyConnect: false
};

// Create Redis client
const redisClient = new Redis(redisConfig);

// Connection event handlers
redisClient.on('connect', () => {
    console.log('✅ Redis client connected');
});

redisClient.on('ready', () => {
    console.log('✅ Redis client ready');
});

redisClient.on('error', (err) => {
    console.error('❌ Redis client error:', err.message);
});

redisClient.on('close', () => {
    console.log('⚠️  Redis client connection closed');
});

redisClient.on('reconnecting', () => {
    console.log('🔄 Redis client reconnecting...');
});

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('Closing Redis connection...');
    await redisClient.quit();
    process.exit(0);
});

export default redisClient;
