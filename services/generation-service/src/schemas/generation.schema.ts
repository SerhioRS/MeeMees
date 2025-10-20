import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Generation extends Document {
    @Prop({ required: true })
    userId: number;

    @Prop({ required: true })
    memeId: string;

    @Prop({ required: true })
    name: string;

    @Prop({
        type: String,
        enum: ['male', 'female'],
        required: true
    })
    gender: string;

    @Prop({
        type: String,
        enum: ['queued', 'processing', 'done', 'failed'],
        default: 'queued'
    })
    status: string;

    @Prop()
    videoUrl?: string;

    @Prop()
    errorMessage?: string;

    @Prop({ default: false })
    isFree: boolean;

    @Prop({ default: Date.now })
    createdAt: Date;

    @Prop({ default: Date.now })
    updatedAt: Date;
}

export const GenerationSchema = SchemaFactory.createForClass(Generation);