export interface IPayment {
    userId: number;
    amount: number;
    currency: string;
    paymentMethod: 'card' | 'crypto' | 'stars';
    status: 'pending' | 'success' | 'failed' | 'cancelled';
    externalPaymentId?: string;
    transactionHash?: string;
    errorMessage?: string;
    quotaAmount: number;
    // Referral attribution
    referrerId?: number;
    commissionAmount?: number;
    utm?: {
        source?: string;
        medium?: string;
        campaign?: string;
        content?: string;
        term?: string;
    };
    completedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

export interface ICreatePayment {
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

export interface IPaymentResponse {
    paymentId: string;
    paymentUrl?: string;
    walletAddress?: string;
    amount: number;
    currency: string;
    expiresAt: Date;
}
