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

    @Prop({ default: Date.now })
    createdAt: Date;

    @Prop({ default: Date.now })
    updatedAt: Date;

    // Реферальная мета-информация и UTM
    @Prop()
    referredBy?: number; // telegramId реферера (пользователь)

    @Prop()
    referredByExpertCode?: string; // код эксперта

    @Prop({
        type: {
            source: { type: String },
            medium: { type: String },
            campaign: { type: String },
            term: { type: String },
            content: { type: String }
        },
        default: {}
    })
    utm?: {
        source?: string;
        medium?: string;
        campaign?: string;
        term?: string;
        content?: string;
    };

    @Prop({ default: false })
    referralBonusClaimed?: boolean;

    @Prop()
    referredAt?: Date;

    // Анти-абуз метки
    @Prop({ default: false })
    suspicious?: boolean;

    @Prop({ default: false })
    blocked?: boolean;
}

export const UserSchema = SchemaFactory.createForClass(User);