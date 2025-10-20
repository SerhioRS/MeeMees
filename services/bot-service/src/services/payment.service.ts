import axios from 'axios';

export interface CreatePaymentRequest {
  userId: number;
  amount: number;
  currency: string;
  paymentMethod: 'card' | 'crypto' | 'stars';
  quotaAmount: number;
  referrerId?: number;
  utm?: {
    source?: string;
    medium?: string;
    campaign?: string;
    content?: string;
    term?: string;
  };
}

export class PaymentClientService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = process.env.PAYMENT_SERVICE_URL || 'http://payment-service:3003';
  }

  async createPayment(payload: CreatePaymentRequest) {
    const res = await axios.post(`${this.baseUrl}/payments`, payload);
    return res.data as {
      paymentId: string;
      amount: number;
      currency: string;
      expiresAt: string;
      paymentUrl?: string;
      walletAddress?: string;
    };
  }

  async markPaymentSuccess(paymentId: string) {
    return axios
      .post(`${this.baseUrl}/payments/webhook/stars`, {
        payment_id: paymentId,
        status: 'success',
      })
      .then((r) => r.data);
  }
}

export function calculatePackagePrice(quantity: number) {
  const baseRub = parseInt(process.env.PRICE_PER_GEN_RUB || '299', 10);
  const baseStars = parseInt(process.env.STARS_PER_GEN || '100', 10);
  const discountMap: Record<number, number> = {
    10: parseFloat(process.env.DISCOUNT_10 || '0.17'),
    100: parseFloat(process.env.DISCOUNT_100 || '0.33'),
    300: parseFloat(process.env.DISCOUNT_300 || '0.4'),
  };

  const discount = discountMap[quantity] || 0;
  const amountRub = Math.round(baseRub * quantity * (1 - discount));
  const amountStars = Math.round(baseStars * quantity * (1 - discount));

  return { amountRub, amountStars };
}

