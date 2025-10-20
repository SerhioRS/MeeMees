import {IUser, ICreateUser} from '../interfaces/user.interface';
import axios from 'axios';

export class UserService {
    private userApi: string;
    constructor() {
        this.userApi = 'http://user-service:3001/users';
    }

    public async createUser(userData: ICreateUser): Promise<IUser> {
        try {
            const response = await axios.post(this.userApi, userData);
            return response.data;
        } catch (error: any) {
            console.log('Error creating user:', error.message);
            throw error;
        }
    }

    // ДОБАВЛЯЕМ НЕДОСТАЮЩИЙ МЕТОД
    public async getUser(telegramId: number): Promise<IUser | null> {
        try {
            const response = await axios.get(`${this.userApi}/${telegramId}`);
            return response.data;
        } catch (error: any) {
            console.log('Error getting user:', error.message);
            return null;
        }
    }

    public async getUserBalance(telegramId: number): Promise<{ freeQuota: number; paidQuota: number }> {
        try {
            const response = await axios.get(`${this.userApi}/${telegramId}/balance`);
            return response.data;
        } catch (error: any) {
            console.log('Error getting user balance:', error.message);
            return { freeQuota: 0, paidQuota: 0 };
        }
    }

    public async addReferral(referrerId: number, referredUserId: number): Promise<{success: boolean, message: string}> {
        try {
            const response = await axios.post(
                `${this.userApi}/referral/${referrerId}/${referredUserId}`
            );
            return response.data;
        } catch (error: any) {
            console.log('Error adding referral:', error.response?.data || error.message);
            return {
                success: false,
                message: error.response?.data?.message || 'Failed to add referral'
            };
        }
    }

    public async addFreeQuota(telegramId: number, amount: number = 1): Promise<void> {
        try {
            await axios.post(`${this.userApi}/${telegramId}/add-free-quota`, { amount });
        } catch (error: any) {
            console.log('Error adding free quota:', error.message);
        }
    }

    // ДОБАВЛЯЕМ ДОПОЛНИТЕЛЬНЫЕ МЕТОДЫ ДЛЯ ПОЛНОТЫ
    public async useFreeQuota(telegramId: number): Promise<boolean> {
        try {
            const response = await axios.post(`${this.userApi}/${telegramId}/quota/free/use`);
            return response.data.success;
        } catch (error: any) {
            console.log('Error using free quota:', error.message);
            return false;
        }
    }

    public async usePaidQuota(telegramId: number): Promise<boolean> {
        try {
            const response = await axios.post(`${this.userApi}/${telegramId}/quota/paid/use`);
            return response.data.success;
        } catch (error: any) {
            console.log('Error using paid quota:', error.message);
            return false;
        }
    }

    public async hasAvailableQuota(telegramId: number): Promise<boolean> {
        try {
            const response = await axios.get(`${this.userApi}/${telegramId}/quota/check`);
            return response.data.hasQuota;
        } catch (error: any) {
            console.log('Error checking quota:', error.message);
            return false;
        }
    }
}