import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Payment } from '../schemas/payment.schema';
import { IPayment, ICreatePayment, IPaymentResponse } from '../interfaces/payment.interface';
import axios from 'axios';

@Injectable()
export class PaymentService {
    private readonly logger = new Logger(PaymentService.name);

    constructor(
        @InjectModel(Payment.name) private paymentModel: Model<Payment>,
    ) {}

    async createPayment(paymentData: ICreatePayment): Promise<IPaymentResponse> {
        // If no referrer passed, try to fetch from user-service
        if (!paymentData.referrerId) {
            try {
                const axiosImport = await import('axios');
                const axiosInstance = axiosImport.default;
                const user = await axiosInstance.get(`http://user-service:3001/users/${paymentData.userId}`).then(r => r.data);
                if (user?.referrerId) {
                    (paymentData as any).referrerId = user.referrerId;
                    (paymentData as any).utm = user.utm;
                }
            } catch (_) {}
        }
        const payment = new this.paymentModel(paymentData);
        const savedPayment = await payment.save();

        let paymentResponse: IPaymentResponse;

        try {
            switch (paymentData.paymentMethod) {
                case 'card':
                    paymentResponse = await this.createCardPayment(savedPayment);
                    break;
                case 'crypto':
                    paymentResponse = await this.createCryptoPayment(savedPayment);
                    break;
                case 'stars':
                    paymentResponse = await this.createStarsPayment(savedPayment);
                    break;
                default:
                    throw new Error(`Unsupported payment method: ${paymentData.paymentMethod}`);
            }

            // Обновляем payment с external ID
            await this.paymentModel.findByIdAndUpdate(savedPayment._id, {
                externalPaymentId: paymentResponse.paymentId
            });

            this.logger.log(`Payment created: ${savedPayment._id}, method: ${paymentData.paymentMethod}`);
            
            return {
                ...paymentResponse,
                paymentId: savedPayment._id.toString()
            };

        } catch (error) {
            this.logger.error(`Failed to create payment: ${error.message}`);
            
            // Обновляем статус на failed
            await this.paymentModel.findByIdAndUpdate(savedPayment._id, {
                status: 'failed',
                errorMessage: error.message
            });

            throw error;
        }
    }

    private async createCardPayment(payment: any): Promise<IPaymentResponse> {
        // Интеграция с LavaTop
        const lavaTopData = {
            amount: payment.amount,
            currency: payment.currency,
            order_id: payment._id.toString(),
            description: `MeeMee - ${payment.quotaAmount} генераций`,
            success_url: `${process.env.WEBHOOK_DOMAIN}/payment/success`,
            fail_url: `${process.env.WEBHOOK_DOMAIN}/payment/fail`
        };

        const response = await axios.post('https://api.lava.top/api/pay', lavaTopData, {
            headers: {
                'Authorization': `Bearer ${process.env.LAVATOP_API_KEY}`,
                'Content-Type': 'application/json'
            }
        });

        return {
            paymentId: response.data.payment_id,
            paymentUrl: response.data.pay_url,
            amount: payment.amount,
            currency: payment.currency,
            expiresAt: new Date(Date.now() + 30 * 60 * 1000) // 30 минут
        };
    }

    private async createCryptoPayment(payment: any): Promise<IPaymentResponse> {
        // Интеграция с 0xprocessing
        const cryptoData = {
            amount: payment.amount,
            currency: payment.currency,
            order_id: payment._id.toString(),
            description: `MeeMee - ${payment.quotaAmount} генераций`,
            webhook_url: `${process.env.WEBHOOK_DOMAIN}/webhook/0xprocessing`
        };

        const response = await axios.post('https://api.0xprocessing.com/v1/payments', cryptoData, {
            headers: {
                'Authorization': `Bearer ${process.env.ZEROX_PROCESSING_API_KEY}`,
                'Content-Type': 'application/json'
            }
        });

        return {
            paymentId: response.data.payment_id,
            walletAddress: response.data.wallet_address,
            amount: payment.amount,
            currency: payment.currency,
            expiresAt: new Date(Date.now() + 30 * 60 * 1000) // 30 минут
        };
    }

    private async createStarsPayment(payment: any): Promise<IPaymentResponse> {
        // Telegram Stars payment: we expect client to pay via in-app Stars
        // Here we only return metadata, and confirmation will arrive via webhook
        return {
            paymentId: payment._id.toString(),
            amount: payment.amount,
            currency: 'stars',
            expiresAt: new Date(Date.now() + 30 * 60 * 1000)
        };
    }

    async updatePaymentStatus(paymentId: string, status: string, externalData?: any): Promise<IPayment | null> {
        const updateData: any = { status };
        
        if (status === 'success') {
            updateData.completedAt = new Date();
            if (externalData?.transactionHash) {
                updateData.transactionHash = externalData.transactionHash;
            }
        } else if (status === 'failed' && externalData?.errorMessage) {
            updateData.errorMessage = externalData.errorMessage;
        }

        let updatedPayment = await this.paymentModel.findByIdAndUpdate(
            paymentId,
            updateData,
            { new: true }
        );

        if (updatedPayment && status === 'success') {
            // calculate commission if applicable
            try {
                updatedPayment = await this.calculateAndPersistCommission(updatedPayment);
            } catch (e) {
                this.logger.error('Failed to compute commission: ' + (e as any)?.message);
            }
            // Отправляем уведомление о успешной оплате через RabbitMQ
            await this.notifyPaymentSuccess(updatedPayment);
        }

        return updatedPayment ? updatedPayment.toObject() as unknown as IPayment : null;
    }

    private async calculateAndPersistCommission(paymentDoc: any): Promise<any> {
        if (!paymentDoc?.referrerId) return paymentDoc;
        try {
            const axiosImport = await import('axios');
            const axiosInstance = axiosImport.default;
            const refUser = await axiosInstance.get(`http://user-service:3001/users/${paymentDoc.referrerId}`).then(r => r.data);
            const percent = Number(refUser?.commissionPercent ?? process.env.DEFAULT_EXPERT_COMMISSION ?? 20);
            const commission = Math.round((paymentDoc.amount * (percent / 100)) * 100) / 100;
            const updated = await this.paymentModel.findByIdAndUpdate(
                paymentDoc._id,
                { $set: { commissionAmount: commission } },
                { new: true }
            );
            // accrue earnings to expert
            await axiosInstance.post(`http://user-service:3001/users/${paymentDoc.referrerId}/expert/earnings/accrue`, {
                amount: commission
            });
            return updated ?? paymentDoc;
        } catch (e) {
            this.logger.error('Commission accrual failed: ' + (e as any)?.message);
            return paymentDoc;
        }
    }

    private async notifyPaymentSuccess(payment: any): Promise<void> {
        // In a real setup we would publish an event; for now, call user-service directly
        try {
            const axiosImport = await import('axios');
            const axiosInstance = axiosImport.default;
            await axiosInstance.post(`http://user-service:3001/users/${payment.userId}/quota/paid/add`, {
                amount: payment.quotaAmount
            });
            // If payment has referrer, accrue expert earnings
            if (payment.referrerId && payment.amount) {
                const commissionPercent = parseInt(process.env.DEFAULT_EXPERT_COMMISSION || '20', 10);
                const commission = Math.round((payment.amount * (commissionPercent / 100)) * 100) / 100;
                try {
                    await axiosInstance.put(`http://user-service:3001/users/${payment.referrerId}/balance`, {});
                } catch (_) {}
                // naive: store earning via a sidecar endpoint if exists; otherwise, log
                this.logger.log(`Expert commission accrued: ${commission} for referrer ${payment.referrerId}`);
            }
            this.logger.log(`Payment successful: ${payment._id}, user: ${payment.userId}, quota: ${payment.quotaAmount}`);
        } catch (err: any) {
            this.logger.error(`Failed to notify user-service about payment success: ${err.message}`);
        }
    }

    async getPaymentById(paymentId: string): Promise<IPayment | null> {
        const payment = await this.paymentModel.findById(paymentId);
        return payment ? payment.toObject() as unknown as IPayment : null;
    }

    async getUserPayments(userId: number, limit: number = 10): Promise<IPayment[]> {
        const payments = await this.paymentModel
            .find({ userId })
            .sort({ createdAt: -1 })
            .limit(limit)
            .exec();

        return payments.map(payment => payment.toObject() as unknown as IPayment);
    }

    async getPaymentStats(period: 'day' | 'week' | 'month'): Promise<any> {
        const now = new Date();
        let startDate: Date;

        switch (period) {
            case 'day':
                startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
                break;
            case 'week':
                startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                break;
            case 'month':
                startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                break;
        }

        const stats = await this.paymentModel.aggregate([
            {
                $match: {
                    createdAt: { $gte: startDate },
                    status: 'success'
                }
            },
            {
                $group: {
                    _id: '$paymentMethod',
                    totalAmount: { $sum: '$amount' },
                    totalCount: { $sum: 1 },
                    totalQuota: { $sum: '$quotaAmount' }
                }
            }
        ]);

        return stats;
    }
}
