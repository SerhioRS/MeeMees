import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Meme extends Document {
    @Prop({ required: true, unique: true })
    id: string;

    @Prop({ required: true })
    name: string;

    @Prop({ required: true })
    prompt: string;

    @Prop()
    coverImage: string;

    @Prop({
        type: String,
        enum: ['active', 'soon', 'hidden'],
        default: 'active'
    })
    status: string;

    @Prop({ default: 0 })
    generationCount: number;

    @Prop({ default: Date.now })
    createdAt: Date;

    @Prop({ default: Date.now })
    updatedAt: Date;
}

export const MemeSchema = SchemaFactory.createForClass(Meme);