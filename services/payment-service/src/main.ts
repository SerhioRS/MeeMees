import { NestFactory } from '@nestjs/core';
import { PaymentModule } from './payment.module';

async function bootstrap() {
  const app = await NestFactory.create(PaymentModule);
  const port = process.env.PORT || 3003;
  await app.listen(port as number);
  // eslint-disable-next-line no-console
  console.log(`Payment service running on port ${port}`);
}

bootstrap();
