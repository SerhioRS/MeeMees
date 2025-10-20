import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Payment } from '../schemas/payment.schema';
import { IPayment, ICreatePayment, IPaymentResponse, IPackage } from '../interfaces/payment.interface';
import axios from 'axios';

@Injectable()
export class PaymentService {
    private readonly logger = new Logger(PaymentService.name);
    private readonly packages: Record<string, IPackage> = {
        g1:   { id: 'g1', quota: 1,   title: '1 генерация',   basePricePerGenStars: 30, discountPercent: 0,  totalStars: 30 },
        g10:  { id: 'g10', quota: 10,  title: '10 генераций',  basePricePerGenStars: 30, discountPercent: 15, totalStars: Math.round(10*30*0.85) },
        g100: { id: 'g100', quota: 100, title: '100 генераций', basePricePerGenStars: 30, discountPercent: 35, totalStars: Math.round(100*30*0.65) },
        g300: { id: 'g300', quota: 300, title: '300 генераций', basePricePerGenStars: 30, discountPercent: 45, totalStars: Math.round(300*30*0.55) },
    };

    constructor(
        @InjectModel(Payment.name) private paymentModel: Model<Payment>,
    ) {}

    async createPayment(paymentData: ICreatePayment): Promise<IPaymentResponse> {
        // If package provided, compute quota and pricing defaults if not set
        let enriched: any = { ...paymentData };
        if (paymentData.packageId && this.packages[paymentData.packageId]) {
            const pkg = this.packages[paymentData.packageId];
            enriched.packageId = pkg.id;
            enriched.quotaAmount = pkg.quota;
            if (!enriched.amount) {
                enriched.amount = pkg.totalStars; // keep currency = XTR stars
                enriched.currency = 'XTR';
            }
            enriched.discountPercent = pkg.discountPercent;
        }

        // Enrich with user referral/expert data and purchase history
        try {
            const axiosLib = (await import('axios')).default;
            const userServiceUrl = process.env.USER_SERVICE_URL || 'http://user-service:3001';
            const [userResp, firstPurchaseCount] = await Promise.all([
                axiosLib.get(`${userServiceUrl}/users/${paymentData.userId}`),
                this.paymentModel.countDocuments({ userId: paymentData.userId, status: 'success' })
            ]);
            const user = userResp.data || {};
            enriched.referrerId = enriched.referrerId ?? user.referredBy;
            enriched.expertCode = enriched.expertCode ?? user.referredByExpertCode;
            enriched.utm = enriched.utm ?? user.utm;
            enriched.isFirstPurchase = firstPurchaseCount === 0;
            // Choose commission percent
            if (enriched.expertCode) {
                enriched.commissionPercent = parseFloat(process.env.EXPERT_COMMISSION_PERCENT || '10');
            } else if (enriched.referrerId) {
                enriched.commissionPercent = parseFloat(process.env.REFERRAL_COMMISSION_PERCENT || '5');
            }
        } catch (e:any) {
            this.logger.warn('Failed to enrich payment with user referral data');
        }

        const payment = new this.paymentModel(enriched);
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
        // For Stars we return amount in stars, paymentId to use in invoice payload
        return {
            paymentId: payment._id.toString(),
            amount: payment.amount,
            currency: payment.currency || 'XTR',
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
            await this.accrueCommissionIfNeeded(updatedPayment as any);
            await this.notifyPaymentSuccess(updatedPayment);
        }

        return updatedPayment ? updatedPayment.toObject() as unknown as IPayment : null;
    }

    private async notifyPaymentSuccess(payment: any): Promise<void> {
        // Отправляем сообщение в RabbitMQ для обновления баланса пользователя
        // Это будет реализовано с RabbitMQ
        this.logger.log(`Payment successful: ${payment._id}, user: ${payment.userId}, quota: ${payment.quotaAmount}`);
        try {
            const userServiceUrl = process.env.USER_SERVICE_URL || 'http://user-service:3001';
            const axiosLib = (await import('axios')).default;
            await axiosLib.post(`${userServiceUrl}/users/${payment.userId}/quota/paid/add`, { amount: payment.quotaAmount });
        } catch (e:any) {
            this.logger.error('Failed to credit paid quota to user', e?.message);
        }
    }

    private async accrueCommissionIfNeeded(payment: any): Promise<void> {
        try {
            if (!payment.referrerId && !payment.expertCode) return;
            if (payment.commissionStatus === 'accrued' || payment.commissionStatus === 'paid') return;

            // Commission only for first purchase, if flagged
            const commissionPercent = payment.commissionPercent ?? parseFloat(process.env.EXPERT_COMMISSION_PERCENT || '10');
            const commissionAmount = Math.round((payment.amount || 0) * commissionPercent / 100);

            await this.paymentModel.findByIdAndUpdate(payment._id, {
                commissionPercent,
                commissionAmount,
                commissionStatus: 'accrued'
            });
            this.logger.log(`Commission accrued: ${commissionAmount} on payment ${payment._id}`);
        } catch (e:any) {
            this.logger.error('Failed to accrue commission', e?.message);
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
