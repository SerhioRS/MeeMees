import { NestFactory } from '@nestjs/core';
import { PaymentModule } from './payment.module';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
    const app = await NestFactory.create(PaymentModule);

    app.useGlobalPipes(new ValidationPipe());
    app.enableCors();

    await app.listen(process.env.PORT || 3003);
    console.log(`Payment service running on port ${process.env.PORT || 3003}`);
}

bootstrap();