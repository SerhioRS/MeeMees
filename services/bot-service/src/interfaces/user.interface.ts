export interface IUser {
    telegramId: number;
    username?: string;
    firstName?: string;
    lastName?: string;
    balance: {
        freeQuota: number;
        paidQuota: number;
    };
    referrals: {
        count: number;
        earned: number;
    };
    referredBy?: number;
    referredByExpertCode?: string;
    utm?: {
        source?: string;
        medium?: string;
        campaign?: string;
        term?: string;
        content?: string;
    };
    createdAt: Date;
    updatedAt: Date;
}

export interface ICreateUser {
    telegramId: number;
    username?: string;
    firstName?: string;
    lastName?: string;
    referredBy?: number;
    referredByExpertCode?: string;
    utm?: {
        source?: string;
        medium?: string;
        campaign?: string;
        term?: string;
        content?: string;
    };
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