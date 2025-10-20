import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Admin extends Document {
    @Prop({ required: true, unique: true })
    username: string;

    @Prop({ required: true })
    password: string; // В продакшене должен быть захеширован

    @Prop({ default: true })
    isActive: boolean;

    @Prop({ default: 'admin' })
    role: string;

    @Prop({ default: Date.now })
    createdAt: Date;

    @Prop({ default: Date.now })
    updatedAt: Date;
}

export const AdminSchema = SchemaFactory.createForClass(Admin);
