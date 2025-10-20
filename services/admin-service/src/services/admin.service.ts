import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Admin } from '../schemas/admin.schema';
import { IAdmin, ILoginRequest, ILoginResponse, IStatsResponse, IUserSearchResponse, INotificationRequest } from '../interfaces/admin.interface';
import axios from 'axios';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class AdminService {
    private readonly logger = new Logger(AdminService.name);

    constructor(
        @InjectModel(Admin.name) private adminModel: Model<Admin>,
    ) {}

    async login(loginData: ILoginRequest): Promise<ILoginResponse> {
        const admin = await this.adminModel.findOne({
            username: loginData.username,
            isActive: true
        });

        if (!admin || admin.password !== loginData.password) {
            throw new UnauthorizedException('Invalid credentials');
        }

        const token = jwt.sign(
            { username: admin.username, role: admin.role },
            process.env.JWT_SECRET || 'admin-secret',
            { expiresIn: '24h' }
        );

        return {
            token,
            admin: {
                username: admin.username,
                isActive: admin.isActive,
                role: admin.role,
                createdAt: (admin as any).createdAt,
                updatedAt: (admin as any).updatedAt
            }
        };
    }

    async getStats(): Promise<IStatsResponse> {
        try {
            // Получаем статистику пользователей
            const usersStats = await this.getUserStats();
            
            // Получаем статистику платежей
            const paymentsStats = await this.getPaymentStats();
            
            // Получаем статистику генераций
            const generationsStats = await this.getGenerationStats();
            
            // Получаем статистику доходов
            const revenueStats = await this.getRevenueStats();

            return {
                users: usersStats,
                payments: paymentsStats,
                generations: generationsStats,
                revenue: revenueStats
            };
        } catch (error) {
            this.logger.error('Error getting stats:', error);
            throw error;
        }
    }

    private async getUserStats(): Promise<any> {
        try {
            const response = await axios.get(`${process.env.USER_SERVICE_URL}/users/stats`);
            return response.data;
        } catch (error) {
            this.logger.error('Error getting user stats:', error);
            return {
                total: 0,
                newToday: 0,
                newThisWeek: 0,
                newThisMonth: 0
            };
        }
    }

    private async getPaymentStats(): Promise<any> {
        try {
            const response = await axios.get(`${process.env.PAYMENT_SERVICE_URL}/payments/stats/month`);
            return response.data;
        } catch (error) {
            this.logger.error('Error getting payment stats:', error);
            return {
                total: 0,
                successful: 0,
                failed: 0,
                byMethod: {
                    card: 0,
                    crypto: 0,
                    stars: 0
                }
            };
        }
    }

    private async getGenerationStats(): Promise<any> {
        try {
            const response = await axios.get(`${process.env.GENERATION_SERVICE_URL}/generations/stats`);
            return response.data;
        } catch (error) {
            this.logger.error('Error getting generation stats:', error);
            return {
                total: 0,
                successful: 0,
                failed: 0,
                pending: 0,
                byMeme: []
            };
        }
    }

    private async getRevenueStats(): Promise<any> {
        try {
            const response = await axios.get(`${process.env.PAYMENT_SERVICE_URL}/payments/revenue`);
            return response.data;
        } catch (error) {
            this.logger.error('Error getting revenue stats:', error);
            return {
                total: 0,
                today: 0,
                thisWeek: 0,
                thisMonth: 0
            };
        }
    }

    async searchUsers(query: string, page: number = 1, limit: number = 20): Promise<IUserSearchResponse> {
        try {
            const response = await axios.get(`${process.env.USER_SERVICE_URL}/users/search`, {
                params: { query, page, limit }
            });
            return response.data;
        } catch (error) {
            this.logger.error('Error searching users:', error);
            return {
                users: [],
                total: 0,
                page,
                limit
            };
        }
    }

    async getUserDetails(telegramId: number): Promise<any> {
        try {
            const [userResponse, paymentsResponse, generationsResponse] = await Promise.all([
                axios.get(`${process.env.USER_SERVICE_URL}/users/${telegramId}`),
                axios.get(`${process.env.PAYMENT_SERVICE_URL}/payments/user/${telegramId}`),
                axios.get(`${process.env.GENERATION_SERVICE_URL}/generations/user/${telegramId}`)
            ]);

            return {
                user: userResponse.data,
                payments: paymentsResponse.data,
                generations: generationsResponse.data
            };
        } catch (error) {
            this.logger.error('Error getting user details:', error);
            throw error;
        }
    }

    async sendNotification(notificationData: INotificationRequest): Promise<any> {
        try {
            // Отправляем уведомление через бот-сервис
            const response = await axios.post(`${process.env.BOT_SERVICE_URL}/admin/notify`, notificationData);
            return response.data;
        } catch (error) {
            this.logger.error('Error sending notification:', error);
            throw error;
        }
    }

    async exportData(type: 'users' | 'payments' | 'generations', format: 'csv' | 'json'): Promise<any> {
        try {
            const response = await axios.get(`${process.env.USER_SERVICE_URL}/admin/export/${type}`, {
                params: { format },
                responseType: 'blob'
            });
            return response.data;
        } catch (error) {
            this.logger.error('Error exporting data:', error);
            throw error;
        }
    }

    async createAdmin(username: string, password: string): Promise<IAdmin> {
        const existingAdmin = await this.adminModel.findOne({ username });
        
        if (existingAdmin) {
            throw new Error('Admin with this username already exists');
        }

        const admin = new this.adminModel({
            username,
            password,
            isActive: true,
            role: 'admin'
        });

        const savedAdmin = await admin.save();
        return {
            username: savedAdmin.username,
            isActive: savedAdmin.isActive,
            role: savedAdmin.role,
            createdAt: (savedAdmin as any).createdAt,
            updatedAt: (savedAdmin as any).updatedAt
        };
    }

    async verifyToken(token: string): Promise<any> {
        try {
            return jwt.verify(token, process.env.JWT_SECRET || 'admin-secret');
        } catch (error) {
            throw new UnauthorizedException('Invalid token');
        }
    }
}
