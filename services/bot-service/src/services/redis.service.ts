import { Injectable, Logger } from '@nestjs/common';
import { createClient, RedisClientType } from 'redis';

@Injectable()
export class RedisService {
    private readonly logger = new Logger(RedisService.name);
    private client: RedisClientType;
    private isConnected = false;

    constructor() {
        this.client = createClient({
            url: process.env.REDIS_URL || 'redis://default:redis_pass_123@redis:6379',
            socket: {
                connectTimeout: 10000,
                reconnectStrategy: (retries) => {
                    if (retries > 10) {
                        this.logger.error('Too many retries on Redis. Connection terminated');
                        return new Error('Too many retries');
                    }
                    return Math.min(retries * 100, 3000);
                }
            }
        });

        this.setupEventListeners();
        this.connect();
    }

    private setupEventListeners(): void {
        this.client.on('connect', () => {
            this.logger.log('✅ Redis Client Connected');
            this.isConnected = true;
        });

        this.client.on('ready', () => {
            this.logger.log('✅ Redis Client Ready');
        });

        this.client.on('error', (err: any) => {
            this.logger.error('❌ Redis Client Error:', err);
            this.isConnected = false;
        });

        this.client.on('end', () => {
            this.logger.warn('🔴 Redis Client Disconnected');
            this.isConnected = false;
        });

        this.client.on('reconnecting', () => {
            this.logger.log('🔄 Redis Client Reconnecting');
        });
    }

    private async connect(): Promise<void> {
        try {
            await this.client.connect();
        } catch (error) {
            this.logger.error('Failed to connect to Redis:', error);
        }
    }

    async get(key: string): Promise<any> {
        if (!this.isConnected) {
            this.logger.warn('Redis not connected for GET operation');
            return null;
        }

        try {
            return await this.client.get(key);
        } catch (error) {
            this.logger.error(`Redis GET error for key ${key}:`, error);
            return null;
        }
    }

    async set(key: string, value: string, ttl?: number): Promise<boolean> {
        if (!this.isConnected) {
            this.logger.warn('Redis not connected for SET operation');
            return false;
        }

        try {
            if (ttl) {
                await this.client.setEx(key, ttl, value);
            } else {
                await this.client.set(key, value);
            }
            return true;
        } catch (error) {
            this.logger.error(`Redis SET error for key ${key}:`, error);
            return false;
        }
    }

    async del(key: string): Promise<boolean> {
        if (!this.isConnected) {
            this.logger.warn('Redis not connected for DEL operation');
            return false;
        }

        try {
            const result = await this.client.del(key);
            return result > 0;
        } catch (error) {
            this.logger.error(`Redis DEL error for key ${key}:`, error);
            return false;
        }
    }

    async exists(key: string): Promise<boolean> {
        if (!this.isConnected) {
            this.logger.warn('Redis not connected for EXISTS operation');
            return false;
        }

        try {
            const result = await this.client.exists(key);
            return result === 1;
        } catch (error) {
            this.logger.error(`Redis EXISTS error for key ${key}:`, error);
            return false;
        }
    }

    async getJson<T>(key: string): Promise<T | null> {
        try {
            const value = await this.get(key);
            if (!value) return null;
            return JSON.parse(value) as T;
        } catch (error) {
            this.logger.error(`Redis GET JSON error for key ${key}:`, error);
            return null;
        }
    }

    async setJson(key: string, value: any, ttl?: number): Promise<boolean> {
        try {
            const stringValue = JSON.stringify(value);
            return await this.set(key, stringValue, ttl);
        } catch (error) {
            this.logger.error(`Redis SET JSON error for key ${key}:`, error);
            return false;
        }
    }

    async keys(pattern: string): Promise<string[]> {
        if (!this.isConnected) {
            this.logger.warn('Redis not connected for KEYS operation');
            return [];
        }

        try {
            return await this.client.keys(pattern);
        } catch (error) {
            this.logger.error(`Redis KEYS error for pattern ${pattern}:`, error);
            return [];
        }
    }

    async expire(key: string, ttl: number): Promise<any> {
        if (!this.isConnected) {
            this.logger.warn('Redis not connected for EXPIRE operation');
            return false;
        }

        try {
            const result = await this.client.expire(key, ttl);
            return result;
        } catch (error) {
            this.logger.error(`Redis EXPIRE error for key ${key}:`, error);
            return false;
        }
    }

    async ttl(key: string): Promise<number> {
        if (!this.isConnected) {
            this.logger.warn('Redis not connected for TTL operation');
            return -2;
        }

        try {
            return await this.client.ttl(key);
        } catch (error) {
            this.logger.error(`Redis TTL error for key ${key}:`, error);
            return -2;
        }
    }

    async incr(key: string): Promise<number | null> {
        if (!this.isConnected) {
            this.logger.warn('Redis not connected for INCR operation');
            return null;
        }

        try {
            return await this.client.incr(key);
        } catch (error) {
            this.logger.error(`Redis INCR error for key ${key}:`, error);
            return null;
        }
    }

    async disconnect(): Promise<void> {
        try {
            await this.client.disconnect();
            this.logger.log('Redis Client Disconnected');
            this.isConnected = false;
        } catch (error) {
            this.logger.error('Redis disconnect error:', error);
        }
    }

    getConnectionStatus(): boolean {
        return this.isConnected;
    }
}