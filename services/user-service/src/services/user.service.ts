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

        const newUser = new this.userModel({
            ...userData,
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

    private async checkExistingReferral(referrerId: number, referredUserId: number): Promise<boolean> {
        const referrer = await this.userModel.findOne({
            telegramId: referrerId,
            'referrals.referredUsers': referredUserId
        });
        return !!referrer;
    }

    private async saveReferralRecord(referrerId: number, referredUserId: number): Promise<void> {
        // Можно сохранить в отдельную коллекцию для аналитики
        const referralRecord = {
            referrerId,
            referredUserId,
            date: new Date(),
            ipAddress: null, // Можно добавить при наличии
            userAgent: null  // Можно добавить при наличии
        };

        // Сохраняем в отдельную коллекцию или в логи
        console.log('Referral record:', referralRecord);
    }

    async addReferral(referrerId: number, referredUserId: number): Promise<{success: boolean, message: string, data?: any}> {
        try {
            // 1. Проверка на самореферал
            if (referrerId === referredUserId) {
                return { success: false, message: 'Self-referral is not allowed' };
            }

            // 2. Проверка существования пользователей
            const [referrer, referredUser] = await Promise.all([
                this.userModel.findOne({ telegramId: referrerId }),
                this.userModel.findOne({ telegramId: referredUserId })
            ]);

            if (!referrer || !referredUser) {
                return { success: false, message: 'User not found' };
            }

            // 3. Проверка, что реферал уже не был приглашен этим пользователем
            const existingReferral = await this.checkExistingReferral(referrerId, referredUserId);
            if (existingReferral) {
                return { success: false, message: 'User already referred by you' };
            }

            // 4. Проверка, что реферал не приглашал других (анти-абуз)
            const hasReferredOthers = await this.userModel.findOne({
                'referrals.referredUsers': referredUserId
            });

            if (hasReferredOthers) {
                return { success: false, message: 'User was already referred by someone else' };
            }

            // 5. ВАЖНО: Проверяем, что пользователь новый (не использовал бонус ранее)
            if (referredUser.hasUsedReferralBonus) {
                return { success: false, message: 'User has already used referral bonus' };
            }

            // 6. Проверяем, что пользователь новый (создан недавно)
            const userAge = Date.now() - referredUser.createdAt.getTime();
            const maxAgeForReferral = 24 * 60 * 60 * 1000; // 24 часа

            if (userAge > maxAgeForReferral) {
                return { success: false, message: 'User account is too old for referral bonus' };
            }

            // 7. Обновляем реферера
            const updatedReferrer = await this.userModel.findOneAndUpdate(
                { telegramId: referrerId },
                {
                    $inc: {
                        'referrals.count': 1,
                        'balance.freeQuota': 1,
                        'referrals.earned': 1
                    },
                    $addToSet: {
                        'referrals.referredUsers': referredUserId
                    }
                },
                { new: true }
            );

            // 8. Даем бонус новому пользователю и помечаем, что бонус использован
            await this.userModel.findOneAndUpdate(
                { telegramId: referredUserId },
                {
                    $inc: { 'balance.freeQuota': 1 },
                    $set: { hasUsedReferralBonus: true }
                }
            );

            // 9. Сохраняем запись о реферале
            await this.saveReferralRecord(referrerId, referredUserId);

            return {
                success: true,
                message: 'Referral added successfully',
                data: {
                    referrerBonus: 1,
                    referredUserBonus: 1,
                    referrerNewBalance: updatedReferrer.balance.freeQuota
                }
            };

        } catch (error) {
            console.error('Error in addReferral:', error);
            return { success: false, message: 'Internal server error' };
        }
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

    async canUserReceiveReferral(userId: number): Promise<{canReceive: boolean, reason?: string}> {
        try {
            const user = await this.userModel.findOne({ telegramId: userId });

            if (!user) {
                return { canReceive: false, reason: 'User not found' };
            }

            // Проверяем, использовал ли уже бонус
            if (user.hasUsedReferralBonus) {
                return { canReceive: false, reason: 'User already used referral bonus' };
            }

            // Проверяем возраст аккаунта
            const userAge = Date.now() - user.createdAt.getTime();
            const maxAgeForReferral = 24 * 60 * 60 * 1000; // 24 часа

            if (userAge > maxAgeForReferral) {
                return { canReceive: false, reason: 'User account is too old' };
            }

            // Проверяем, не был ли уже приглашен
            const wasReferred = await this.userModel.findOne({
                'referrals.referredUsers': userId
            });

            if (wasReferred) {
                return { canReceive: false, reason: 'User was already referred' };
            }

            return { canReceive: true };
        } catch (error) {
            console.error('Error in canUserReceiveReferral:', error);
            return { canReceive: false, reason: 'Internal error' };
        }
    }
}