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
}

export interface IPaymentResponse {
    paymentId: string;
    paymentUrl?: string;
    walletAddress?: string;
    amount: number;
    currency: string;
    expiresAt: Date;
}
