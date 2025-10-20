import { NestFactory } from '@nestjs/core';
import { GenerationModule } from './generation.module';
import { QueueService } from './services/queue.service';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
    const app = await NestFactory.create(GenerationModule);

    app.useGlobalPipes(new ValidationPipe());
    app.enableCors();

    // Установите глобальный префикс если нужно
    app.setGlobalPrefix('api');

    await app.listen(process.env.PORT || 3004);
    console.log(`🚀 Generation service running on port ${process.env.PORT || 3004}`);

    // Запускаем обработку очереди генераций
    const queueService = app.get(QueueService);
    await queueService.startProcessing();
    console.log('🚀 Generation queue started');
}

bootstrap();