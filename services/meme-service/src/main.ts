import { NestFactory } from '@nestjs/core';
import { MemeModule } from './meme.module';

async function bootstrap() {
    const app = await NestFactory.create(MemeModule);
    await app.listen(process.env.PORT || 3002);
    console.log(`Meme service running on port ${process.env.PORT || 3002}`);
}
bootstrap();