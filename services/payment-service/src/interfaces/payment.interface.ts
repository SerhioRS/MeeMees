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
    packageId?: 'g1' | 'g10' | 'g100' | 'g300';
    discountPercent?: number;
    // referral/commission tracking
    referrerId?: number;
    expertCode?: string;
    commissionPercent?: number;
    commissionAmount?: number;
    commissionStatus?: 'pending' | 'accrued' | 'paid';
    isFirstPurchase?: boolean;
    utm?: {
        source?: string;
        medium?: string;
        campaign?: string;
        term?: string;
        content?: string;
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
    packageId?: 'g1' | 'g10' | 'g100' | 'g300';
    referrerId?: number;
    expertCode?: string;
    utm?: {
        source?: string;
        medium?: string;
        campaign?: string;
        term?: string;
        content?: string;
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

export interface IPackage {
    id: 'g1' | 'g10' | 'g100' | 'g300';
    quota: number;
    title: string;
    basePricePerGenStars: number; // in XTR units per generation
    discountPercent: number; // 0..100
    totalStars: number; // computed
}
