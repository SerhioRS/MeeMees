import { NestFactory } from '@nestjs/core';
import { MainModule } from './main.module';

async function bootstrap() {
    const app = await NestFactory.create(MainModule);
    await app.listen(process.env.PORT || 3001);
    console.log(`User service running on port ${process.env.PORT || 3001}`);
}
bootstrap();