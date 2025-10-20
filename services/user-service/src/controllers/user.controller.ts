import { Controller, Get, Post, Put, Body, Param, Query, BadRequestException } from '@nestjs/common';
import { UserService } from '../services/user.service';
import { ICreateUser, IUpdateBalance } from '../interfaces/user.interface';

@Controller('users')
export class UserController {
    constructor(private readonly userService: UserService) {}

    @Post()
    async createUser(@Body() userData: ICreateUser) {
        return await this.userService.createUser(userData);
    }

    @Get(':telegramId')
    async getUser(@Param('telegramId') telegramId: string) {
        return await this.userService.getUser(parseInt(telegramId));
    }

    @Get(':telegramId/balance')
    async getUserBalance(@Param('telegramId') telegramId: string) {
        return await this.userService.getUserBalance(parseInt(telegramId));
    }

    @Get(':telegramId/quota/check')
    async checkQuota(@Param('telegramId') telegramId: string) {
        return {
            hasQuota: await this.userService.hasAvailableQuota(parseInt(telegramId))
        };
    }

    @Put(':telegramId/balance')
    async updateBalance(
        @Param('telegramId') telegramId: string,
        @Body() updateData: Omit<IUpdateBalance, 'telegramId'>
    ) {
        return await this.userService.updateBalance({
            telegramId: parseInt(telegramId),
            ...updateData
        });
    }

    @Post(':telegramId/quota/free/use')
    async useFreeQuota(@Param('telegramId') telegramId: string) {
        const success = await this.userService.useFreeQuota(parseInt(telegramId));
        return { success };
    }

    @Post(':telegramId/quota/paid/use')
    async usePaidQuota(@Param('telegramId') telegramId: string) {
        const success = await this.userService.usePaidQuota(parseInt(telegramId));
        return { success };
    }

    // ИСПРАВЛЕННЫЙ МЕТОД - правильные параметры
    @Post('referral/:referrerId/:referredUserId')
    async addReferral(
        @Param('referrerId') referrerId: string,
        @Param('referredUserId') referredUserId: string
    ) {
        const result = await this.userService.addReferral(
            parseInt(referrerId),
            parseInt(referredUserId)
        );

        if (!result.success) {
            throw new BadRequestException(result.message);
        }

        return result;
    }

    @Post(':telegramId/quota/free/add')
    async addFreeQuota(
        @Param('telegramId') telegramId: string,
        @Body() { amount }: { amount: number }
    ) {
        return await this.userService.addFreeQuota(parseInt(telegramId), amount);
    }

    @Post(':telegramId/quota/paid/add')
    async addPaidQuota(
        @Param('telegramId') telegramId: string,
        @Body() { amount }: { amount: number }
    ) {
        return await this.userService.addPaidQuota(parseInt(telegramId), amount);
    }

    @Get('search')
    async searchUsers(
        @Query('query') query: string,
        @Query('page') page: number = 1,
        @Query('limit') limit: number = 20
    ) {
        return await this.userService.searchUsers(query, page, limit);
    }

    @Get('stats')
    async getUserStats() {
        return await this.userService.getUserStats();
    }


}