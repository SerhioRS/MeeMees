export interface IAdmin {
    username: string;
    isActive: boolean;
    role: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface ILoginRequest {
    username: string;
    password: string;
}

export interface ILoginResponse {
    token: string;
    admin: IAdmin;
}

export interface IStatsResponse {
    users: {
        total: number;
        newToday: number;
        newThisWeek: number;
        newThisMonth: number;
    };
    payments: {
        total: number;
        successful: number;
        failed: number;
        byMethod: {
            card: number;
            crypto: number;
            stars: number;
        };
    };
    generations: {
        total: number;
        successful: number;
        failed: number;
        pending: number;
        byMeme: Array<{
            memeId: string;
            memeName: string;
            count: number;
        }>;
    };
    revenue: {
        total: number;
        today: number;
        thisWeek: number;
        thisMonth: number;
    };
}

export interface IUserSearchResponse {
    users: Array<{
        telegramId: number;
        username?: string;
        firstName?: string;
        lastName?: string;
        balance: {
            freeQuota: number;
            paidQuota: number;
        };
        createdAt: Date;
        lastActivity?: Date;
    }>;
    total: number;
    page: number;
    limit: number;
}

export interface INotificationRequest {
    message: string;
    imageUrl?: string;
    buttonText?: string;
    buttonUrl?: string;
    targetUsers?: 'all' | 'active' | number[]; // all, active, или список telegramId
}
