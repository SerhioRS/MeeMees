import { Injectable, Logger } from '@nestjs/common';
import { createClient, RedisClientType } from 'redis';

@Injectable()
export class RedisService {
    private readonly logger = new Logger(RedisService.name);
    private client: RedisClientType;

    constructor() {
        this.client = createClient({
            url: process.env.REDIS_URL || 'redis://localhost:6379'
        });

        this.client.on('error', (err) => {
            this.logger.error('Redis Client Error:', err);
        });

        this.client.on('connect', () => {
            this.logger.log('Redis Client Connected');
        });

        this.connect();
    }

    private async connect(): Promise<void> {
        try {
            await this.client.connect();
        } catch (error) {
            this.logger.error('Failed to connect to Redis:', error);
        }
    }

    async get(key: string): Promise<string | null> {
        try {
            return await this.client.get(key);
        } catch (error) {
            this.logger.error(`Redis GET error for key ${key}:`, error);
            return null;
        }
    }

    async set(key: string, value: string, ttl?: number): Promise<boolean> {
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
        try {
            await this.client.del(key);
            return true;
        } catch (error) {
            this.logger.error(`Redis DEL error for key ${key}:`, error);
            return false;
        }
    }

    async exists(key: string): Promise<boolean> {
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
            return value ? JSON.parse(value) : null;
        } catch (error) {
            this.logger.error(`Redis GET JSON error for key ${key}:`, error);
            return null;
        }
    }

    async setJson(key: string, value: any, ttl?: number): Promise<boolean> {
        try {
            return await this.set(key, JSON.stringify(value), ttl);
        } catch (error) {
            this.logger.error(`Redis SET JSON error for key ${key}:`, error);
            return false;
        }
    }

    async disconnect(): Promise<void> {
        try {
            await this.client.disconnect();
            this.logger.log('Redis Client Disconnected');
        } catch (error) {
            this.logger.error('Redis disconnect error:', error);
        }
    }
}
