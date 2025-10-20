import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class User extends Document {
    @Prop({ required: true, unique: true })
    telegramId: number;

    @Prop()
    username?: string;

    @Prop()
    firstName?: string;

    @Prop()
    lastName?: string;

    @Prop({
        type: {
            freeQuota: { type: Number, default: 1 },
            paidQuota: { type: Number, default: 0 }
        },
        default: {}
    })
    balance: {
        freeQuota: number;
        paidQuota: number;
    };

    @Prop({
        type: {
            count: { type: Number, default: 0 },
            earned: { type: Number, default: 0 },
            referredUsers: [{ type: Number }]
        },
        default: {}
    })
    referrals: {
        count: number;
        earned: number;
        referredUsers: number[];
    };

    // ДОБАВЛЯЕМ НОВОЕ ПОЛЕ
    @Prop({ default: false })
    hasUsedReferralBonus: boolean;

    @Prop({ default: Date.now })
    createdAt: Date;

    @Prop({ default: Date.now })
    updatedAt: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);