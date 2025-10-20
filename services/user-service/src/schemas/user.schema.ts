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
            earned: { type: Number, default: 0 }
        },
        default: {}
    })
    referrals: {
        count: number;
        earned: number;
    };

    @Prop({
        type: [
            {
                userId: { type: Number },
                at: { type: Date, default: Date.now }
            }
        ],
        default: []
    })
    referralEvents?: Array<{ userId: number; at: Date }>;

    // Telegram expert referral system
    @Prop()
    referrerId?: number;

    @Prop({
        type: {
            source: { type: String },
            medium: { type: String },
            campaign: { type: String },
            content: { type: String },
            term: { type: String }
        },
        default: {}
    })
    utm?: {
        source?: string;
        medium?: string;
        campaign?: string;
        content?: string;
        term?: string;
    };

    @Prop({ default: false })
    isExpert: boolean;

    // Default commission percent for expert (e.g., 20 = 20%)
    @Prop({ default: 0 })
    commissionPercent: number;

    @Prop({
        type: {
            totalEarnings: { type: Number, default: 0 },
            totalPayouts: { type: Number, default: 0 }
        },
        default: {}
    })
    expert?: {
        totalEarnings: number;
        totalPayouts: number;
    };

    // Anti-abuse flags
    @Prop({ default: false })
    isBlocked?: boolean;

    @Prop({ default: Date.now })
    createdAt: Date;

    @Prop({ default: Date.now })
    updatedAt: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);