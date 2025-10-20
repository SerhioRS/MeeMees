import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UserModule } from './user.module';

@Module({
    imports: [
        MongooseModule.forRoot(process.env.MONGODB_URI || 'mongodb://admin:strong_password_123@mongodb:27017/meemee?authSource=admin'),
        UserModule
    ]
})
export class MainModule {}