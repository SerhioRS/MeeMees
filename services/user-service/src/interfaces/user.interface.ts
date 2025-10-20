export interface IUser {
    telegramId: number;
    username?: string;
    firstName?: string;
    lastName?: string;
    referrerId?: number;
    utm?: {
        source?: string;
        medium?: string;
        campaign?: string;
        content?: string;
        term?: string;
    };
    isExpert?: boolean;
    commissionPercent?: number;
    isBlocked?: boolean;
    balance: {
        freeQuota: number;
        paidQuota: number;
    };
    referrals: {
        count: number;
        earned: number;
    };
    createdAt: Date;
    updatedAt: Date;
}

export interface ICreateUser {
    telegramId: number;
    username?: string;
    firstName?: string;
    lastName?: string;
    referrerId?: number;
    utm?: {
        source?: string;
        medium?: string;
        campaign?: string;
        content?: string;
        term?: string;
    };
    isExpert?: boolean;
    commissionPercent?: number;
}

export interface IUpdateBalance {
    telegramId: number;
    freeQuota?: number;
    paidQuota?: number;
}

export interface IUserService {
    createUser(userData: ICreateUser): Promise<IUser>;
    getUser(telegramId: number): Promise<IUser | null>;
    updateBalance(updateData: IUpdateBalance): Promise<IUser>;
    useFreeQuota(telegramId: number): Promise<boolean>;
    usePaidQuota(telegramId: number): Promise<boolean>;
    addReferral(telegramId: number): Promise<IUser>;
}