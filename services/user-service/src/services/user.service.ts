import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from '../schemas/user.schema';
import { IUser, ICreateUser, IUpdateBalance } from '../interfaces/user.interface';

@Injectable()
export class UserService {
    constructor(
        @InjectModel(User.name) private userModel: Model<User>
    ) {}

    public async createUser(userData: ICreateUser): Promise<IUser> {
        const existingUser = await this.userModel.findOne({
            telegramId: userData.telegramId
        });

        if (existingUser) {
            return existingUser.toObject() as unknown as IUser;
        }

        const commissionPercent =
            typeof userData.commissionPercent === 'number'
                ? userData.commissionPercent
                : parseInt(process.env.DEFAULT_EXPERT_COMMISSION || '20');

        const newUser = new this.userModel({
            ...userData,
            isExpert: Boolean(userData.isExpert),
            commissionPercent: isNaN(commissionPercent) ? 0 : commissionPercent,
            balance: {
                freeQuota: parseInt(process.env.FREE_QUOTA || '1'),
                paidQuota: 0
            }
        });

        const savedUser = await newUser.save();
        return savedUser.toObject() as unknown as IUser;
    }

    public async getUser(telegramId: number): Promise<IUser | null> {
        const user = await this.userModel.findOne({ telegramId: telegramId });
        return user ? user.toObject() as unknown as IUser : null;
    }

    async getOrCreateUser(telegramId: number, userData?: Partial<ICreateUser>): Promise<IUser> {
        let user = await this.getUser(telegramId);

        if (!user) {
            user = await this.createUser({
                telegramId,
                username: userData?.username,
                firstName: userData?.firstName,
                lastName: userData?.lastName
            });
        }

        return user;
    }

    async updateBalance(updateData: IUpdateBalance): Promise<IUser> {
        const updateFields: any = {};

        if (updateData.freeQuota !== undefined) {
            updateFields['balance.freeQuota'] = updateData.freeQuota;
        }

        if (updateData.paidQuota !== undefined) {
            updateFields['balance.paidQuota'] = updateData.paidQuota;
        }

        const updatedUser = await this.userModel.findOneAndUpdate(
            { telegramId: updateData.telegramId },
            { $set: updateFields },
            { new: true }
        );

        return updatedUser ? updatedUser.toObject() as unknown as IUser : null;
    }

    async useFreeQuota(telegramId: number): Promise<boolean> {
        const user = await this.userModel.findOne({ telegramId });

        if (!user || user.balance.freeQuota <= 0) {
            return false;
        }

        await this.userModel.updateOne(
            { telegramId: telegramId },
            { $inc: { 'balance.freeQuota': -1 } }
        );

        return true;
    }

    async usePaidQuota(telegramId: number): Promise<boolean> {
        const user = await this.userModel.findOne({ telegramId });

        if (!user || user.balance.paidQuota <= 0) {
            return false;
        }

        await this.userModel.updateOne(
            { telegramId: telegramId },
            { $inc: { 'balance.paidQuota': -1 } }
        );

        return true;
    }

    async addFreeQuota(telegramId: number, amount: number = 1): Promise<IUser> {
        const updatedUser = await this.userModel.findOneAndUpdate(
            { telegramId: telegramId },
            { $inc: { 'balance.freeQuota': amount } },
            { new: true }
        );

        return updatedUser ? updatedUser.toObject() as unknown as IUser : null;
    }

    async addPaidQuota(telegramId: number, amount: number): Promise<IUser> {
        const updatedUser = await this.userModel.findOneAndUpdate(
            { telegramId: telegramId },
            { $inc: { 'balance.paidQuota': amount } },
            { new: true }
        );

        return updatedUser ? updatedUser.toObject() as unknown as IUser : null;
    }

    async addReferral(referrerId: number, referredUserId?: number): Promise<IUser> {
        const now = new Date();
        // Anti-abuse: limit to 10 referrals per hour and skip if referrer is blocked
        const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
        const referrer = await this.userModel.findOne({ telegramId: referrerId });
        if (!referrer) return null as any;
        if ((referrer as any).isBlocked) {
            return referrer.toObject() as unknown as IUser;
        }

        const recent = (referrer as any).referralEvents?.filter((e: any) => e.at > oneHourAgo) || [];
        if (recent.length >= 10) {
            return referrer.toObject() as unknown as IUser;
        }

        // prevent duplicate referral accounting for the same referred user
        if (referredUserId && (referrer as any).referralEvents?.some((e: any) => e.userId === referredUserId)) {
            return referrer.toObject() as unknown as IUser;
        }

        const updatedUser = await this.userModel.findOneAndUpdate(
            { telegramId: referrerId },
            {
                $inc: {
                    'referrals.count': 1,
                    'balance.freeQuota': 1,
                    'referrals.earned': 1
                },
                $push: {
                    referralEvents: { userId: referredUserId ?? 0, at: now }
                }
            },
            { new: true }
        );

        return updatedUser ? (updatedUser.toObject() as unknown as IUser) : null;
    }

    async setReferrerAndUtm(
        telegramId: number,
        referrerId?: number,
        utm?: { source?: string; medium?: string; campaign?: string; content?: string; term?: string }
    ): Promise<IUser | null> {
        const current = await this.userModel.findOne({ telegramId });
        if (!current) return null as any;
        const update: any = {};
        // set once, avoid self-referral
        if (referrerId && !current.referrerId && referrerId !== telegramId) {
            update.referrerId = referrerId;
        }
        if (utm) {
            update.utm = utm;
        }

        const updatedUser = await this.userModel.findOneAndUpdate(
            { telegramId },
            { $set: update },
            { new: true }
        );

        return updatedUser ? (updatedUser.toObject() as unknown as IUser) : null;
    }

    async accrueExpertEarnings(telegramId: number, amount: number): Promise<IUser | null> {
        const updatedUser = await this.userModel.findOneAndUpdate(
            { telegramId },
            { $inc: { 'expert.totalEarnings': amount } },
            { new: true }
        );
        return updatedUser ? (updatedUser.toObject() as unknown as IUser) : null;
    }

    async accrueExpertPayout(telegramId: number, amount: number): Promise<IUser | null> {
        const updatedUser = await this.userModel.findOneAndUpdate(
            { telegramId },
            { $inc: { 'expert.totalPayouts': amount } },
            { new: true }
        );
        return updatedUser ? (updatedUser.toObject() as unknown as IUser) : null;
    }

    async setExpertProfile(
        telegramId: number,
        isExpert: boolean,
        commissionPercent?: number
    ): Promise<IUser | null> {
        const update: any = { isExpert };
        if (typeof commissionPercent === 'number') {
            update.commissionPercent = commissionPercent;
        }
        const updatedUser = await this.userModel.findOneAndUpdate(
            { telegramId },
            { $set: update },
            { new: true }
        );
        return updatedUser ? (updatedUser.toObject() as unknown as IUser) : null;
    }

    async setBlocked(telegramId: number, blocked: boolean): Promise<IUser | null> {
        const updatedUser = await this.userModel.findOneAndUpdate(
            { telegramId },
            { $set: { isBlocked: blocked } },
            { new: true }
        );
        return updatedUser ? (updatedUser.toObject() as unknown as IUser) : null;
    }

    async hasAvailableQuota(telegramId: number): Promise<boolean> {
        const user = await this.userModel.findOne({ telegramId });
        return user ? (user.balance.freeQuota > 0 || user.balance.paidQuota > 0) : false;
    }

    async getUserBalance(telegramId: number): Promise<{ freeQuota: number; paidQuota: number }> {
        const user = await this.userModel.findOne({ telegramId });
        return user ? user.balance : { freeQuota: 0, paidQuota: 0 };
    }

    async searchUsers(query: string, page: number = 1, limit: number = 20): Promise<any> {
        const skip = (page - 1) * limit;
        
        const filter: any = {};
        if (query) {
            filter.$or = [
                { username: { $regex: query, $options: 'i' } },
                { firstName: { $regex: query, $options: 'i' } },
                { lastName: { $regex: query, $options: 'i' } }
            ];
        }

        const [users, total] = await Promise.all([
            this.userModel.find(filter)
                .select('telegramId username firstName lastName balance createdAt updatedAt')
                .skip(skip)
                .limit(limit)
                .sort({ createdAt: -1 })
                .exec(),
            this.userModel.countDocuments(filter)
        ]);

        return {
            users: users.map(user => user.toObject()),
            total,
            page,
            limit
        };
    }

    async getUserStats(): Promise<any> {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

        const [total, newToday, newThisWeek, newThisMonth] = await Promise.all([
            this.userModel.countDocuments(),
            this.userModel.countDocuments({ createdAt: { $gte: today } }),
            this.userModel.countDocuments({ createdAt: { $gte: weekAgo } }),
            this.userModel.countDocuments({ createdAt: { $gte: monthAgo } })
        ]);

        return {
            total,
            newToday,
            newThisWeek,
            newThisMonth
        };
    }
}