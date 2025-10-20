// src/services/user-state.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from './redis.service';

export interface IUserState {
    step: 'name' | 'gender' | 'confirm';
    memeId?: string;
    name?: string;
    gender?: string;
    timestamp?: number;
}

@Injectable()
export class UserStateService {
    private readonly logger = new Logger(UserStateService.name);
    private readonly STATE_TTL = 3600; // 1 час

    constructor(private readonly redisService: RedisService) {}

    private getUserStateKey(telegramId: number): string {
        return `user:${telegramId}:state`;
    }

    async getUserState(telegramId: number): Promise<IUserState | null> {
        try {
            const state = await this.redisService.getJson<IUserState>(this.getUserStateKey(telegramId));

            if (state && state.timestamp) {
                // Проверяем, не устарело ли состояние
                const now = Date.now();
                const stateAge = now - state.timestamp;
                const maxAge = this.STATE_TTL * 1000; // в миллисекундах

                if (stateAge > maxAge) {
                    this.logger.log(`User state expired for ${telegramId}`);
                    await this.clearUserState(telegramId);
                    return null;
                }
            }

            return state;
        } catch (error) {
            this.logger.error(`Error getting user state for ${telegramId}:`, error);
            return null;
        }
    }

    async saveUserState(telegramId: number, state: IUserState): Promise<boolean> {
        try {
            const stateWithTimestamp = {
                ...state,
                timestamp: Date.now()
            };

            return await this.redisService.setJson(
                this.getUserStateKey(telegramId),
                stateWithTimestamp,
                this.STATE_TTL
            );
        } catch (error) {
            this.logger.error(`Error saving user state for ${telegramId}:`, error);
            return false;
        }
    }

    async clearUserState(telegramId: number): Promise<boolean> {
        try {
            return await this.redisService.del(this.getUserStateKey(telegramId));
        } catch (error) {
            this.logger.error(`Error clearing user state for ${telegramId}:`, error);
            return false;
        }
    }

    async updateUserState(telegramId: number, updates: Partial<IUserState>): Promise<boolean> {
        try {
            const currentState = await this.getUserState(telegramId);
            if (!currentState) {
                return false;
            }

            const updatedState = {
                ...currentState,
                ...updates,
                timestamp: Date.now()
            };

            return await this.saveUserState(telegramId, updatedState);
        } catch (error) {
            this.logger.error(`Error updating user state for ${telegramId}:`, error);
            return false;
        }
    }

    async getUserStateByStep(step: IUserState['step']): Promise<number[]> {
        try {
            const allKeys = await this.redisService.keys('user:*:state');
            const usersWithStep: number[] = [];

            for (const key of allKeys) {
                const state = await this.redisService.getJson<IUserState>(key);
                if (state && state.step === step) {
                    const telegramId = parseInt(key.split(':')[1]);
                    if (!isNaN(telegramId)) {
                        usersWithStep.push(telegramId);
                    }
                }
            }

            return usersWithStep;
        } catch (error) {
            this.logger.error(`Error getting users by step ${step}:`, error);
            return [];
        }
    }
}