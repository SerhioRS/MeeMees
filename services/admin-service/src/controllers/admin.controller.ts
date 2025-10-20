import { Controller, Post, Get, Body, Query, Headers, UseGuards } from '@nestjs/common';
import { AdminService } from '../services/admin.service';
import { ILoginRequest, INotificationRequest } from '../interfaces/admin.interface';

@Controller('admin')
export class AdminController {
    constructor(private readonly adminService: AdminService) {}

    @Post('login')
    async login(@Body() loginData: ILoginRequest) {
        return await this.adminService.login(loginData);
    }

    @Get('stats')
    async getStats(@Headers('authorization') auth: string) {
        const token = auth?.replace('Bearer ', '');
        await this.adminService.verifyToken(token);
        return await this.adminService.getStats();
    }

    @Get('users/search')
    async searchUsers(
        @Headers('authorization') auth: string,
        @Query('query') query: string,
        @Query('page') page: number = 1,
        @Query('limit') limit: number = 20
    ) {
        const token = auth?.replace('Bearer ', '');
        await this.adminService.verifyToken(token);
        return await this.adminService.searchUsers(query, page, limit);
    }

    @Get('users/:telegramId')
    async getUserDetails(
        @Headers('authorization') auth: string,
        @Query('telegramId') telegramId: number
    ) {
        const token = auth?.replace('Bearer ', '');
        await this.adminService.verifyToken(token);
        return await this.adminService.getUserDetails(telegramId);
    }

    @Post('notify')
    async sendNotification(
        @Headers('authorization') auth: string,
        @Body() notificationData: INotificationRequest
    ) {
        const token = auth?.replace('Bearer ', '');
        await this.adminService.verifyToken(token);
        return await this.adminService.sendNotification(notificationData);
    }

    @Get('export/:type')
    async exportData(
        @Headers('authorization') auth: string,
        @Query('type') type: 'users' | 'payments' | 'generations',
        @Query('format') format: 'csv' | 'json'
    ) {
        const token = auth?.replace('Bearer ', '');
        await this.adminService.verifyToken(token);
        return await this.adminService.exportData(type, format);
    }

    @Post('create-admin')
    async createAdmin(
        @Headers('authorization') auth: string,
        @Body() adminData: { username: string; password: string }
    ) {
        const token = auth?.replace('Bearer ', '');
        await this.adminService.verifyToken(token);
        return await this.adminService.createAdmin(adminData.username, adminData.password);
    }
}
