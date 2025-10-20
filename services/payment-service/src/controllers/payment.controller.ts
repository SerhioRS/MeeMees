import { Controller, Post, Get, Body, Param, Query } from '@nestjs/common';
import { PaymentService } from '../services/payment.service';
import { ICreatePayment } from '../interfaces/payment.interface';

@Controller('payments')
export class PaymentController {
    constructor(private readonly paymentService: PaymentService) {}

    @Post()
    async createPayment(@Body() paymentData: ICreatePayment) {
        return await this.paymentService.createPayment(paymentData);
    }

    @Get(':id')
    async getPayment(@Param('id') id: string) {
        return await this.paymentService.getPaymentById(id);
    }

    @Get('user/:userId')
    async getUserPayments(
        @Param('userId') userId: number,
        @Query('limit') limit?: number
    ) {
        return await this.paymentService.getUserPayments(userId, limit);
    }

    @Get('stats/:period')
    async getPaymentStats(@Param('period') period: 'day' | 'week' | 'month') {
        return await this.paymentService.getPaymentStats(period);
    }

    @Post('webhook/lavatop')
    async lavatopWebhook(@Body() webhookData: any) {
        // Обработка webhook от LavaTop
        const { order_id, status, transaction_id } = webhookData;
        
        if (status === 'success') {
            await this.paymentService.updatePaymentStatus(order_id, 'success', {
                transactionHash: transaction_id
            });
        } else {
            await this.paymentService.updatePaymentStatus(order_id, 'failed', {
                errorMessage: 'Payment failed'
            });
        }

        return { status: 'ok' };
    }

    @Post('webhook/0xprocessing')
    async zeroxProcessingWebhook(@Body() webhookData: any) {
        // Обработка webhook от 0xprocessing
        const { order_id, status, tx_hash } = webhookData;
        
        if (status === 'completed') {
            await this.paymentService.updatePaymentStatus(order_id, 'success', {
                transactionHash: tx_hash
            });
        } else {
            await this.paymentService.updatePaymentStatus(order_id, 'failed', {
                errorMessage: 'Payment failed'
            });
        }

        return { status: 'ok' };
    }

    @Post('webhook/stars')
    async telegramStarsWebhook(@Body() webhookData: any) {
        // Expected minimal payload: { payment_id, status, stars_amount, user_id }
        const { payment_id, status } = webhookData || {};

        if (!payment_id) {
            return { status: 'error', message: 'payment_id is required' };
        }

        if (status === 'success' || status === 'completed' || status === 'paid') {
            await this.paymentService.updatePaymentStatus(payment_id, 'success', {});
        } else if (status === 'failed' || status === 'cancelled') {
            await this.paymentService.updatePaymentStatus(payment_id, 'failed', { errorMessage: status });
        }

        return { status: 'ok' };
    }
}
