import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PaymentController } from './controllers/payment.controller';
import { PaymentService } from './services/payment.service';
import { Payment, PaymentSchema } from './schemas/payment.schema';

@Module({
    imports: [
        MongooseModule.forRoot(process.env.MONGODB_URI || 'mongodb://admin:strong_password_123@mongodb:27017/meemee?authSource=admin'),
        MongooseModule.forFeature([{ name: Payment.name, schema: PaymentSchema }])
    ],
    controllers: [PaymentController],
    providers: [PaymentService],
    exports: [PaymentService]
})
export class PaymentModule {}