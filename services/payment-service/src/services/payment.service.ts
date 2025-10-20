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
        // Telegram Stars - будет реализовано позже
        return {
            paymentId: payment._id.toString(),
            amount: payment.amount,
            currency: payment.currency,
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

        const updatedPayment = await this.paymentModel.findByIdAndUpdate(
            paymentId,
            updateData,
            { new: true }
        );

        if (updatedPayment && status === 'success') {
            // Отправляем уведомление о успешной оплате через RabbitMQ
            await this.notifyPaymentSuccess(updatedPayment);
        }

        return updatedPayment ? updatedPayment.toObject() as unknown as IPayment : null;
    }

    private async notifyPaymentSuccess(payment: any): Promise<void> {
        // Отправляем сообщение в RabbitMQ для обновления баланса пользователя
        // Это будет реализовано с RabbitMQ
        this.logger.log(`Payment successful: ${payment._id}, user: ${payment.userId}, quota: ${payment.quotaAmount}`);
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
