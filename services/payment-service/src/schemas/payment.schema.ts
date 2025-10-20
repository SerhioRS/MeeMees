import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Payment extends Document {
    @Prop({ required: true })
    userId: number;

    @Prop({ required: true })
    amount: number;

    @Prop({ required: true })
    currency: string;

    @Prop({
        type: String,
        enum: ['card', 'crypto', 'stars'],
        required: true
    })
    paymentMethod: string;

    @Prop({
        type: String,
        enum: ['pending', 'success', 'failed', 'cancelled'],
        default: 'pending'
    })
    status: string;

    @Prop()
    externalPaymentId?: string;

    @Prop()
    transactionHash?: string;

    @Prop()
    errorMessage?: string;

    @Prop({ default: 1 })
    quotaAmount: number;

    // Referral attribution
    @Prop()
    referrerId?: number;

    @Prop({ default: 0 })
    commissionAmount?: number;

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

    @Prop()
    completedAt?: Date;

    @Prop({ default: Date.now })
    createdAt: Date;

    @Prop({ default: Date.now })
    updatedAt: Date;
}

export const PaymentSchema = SchemaFactory.createForClass(Payment);
