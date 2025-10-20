import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { GenerationService } from './services/generation.service';
import { QueueService } from './services/queue.service';
import { Veo3Service } from './services/veo3.service';
import { RedisService } from './services/redis.service';
import { GenerationController } from './controllers/generation.controller';
import { Generation, GenerationSchema } from './schemas/generation.schema';

@Module({
    imports: [
        MongooseModule.forRoot(process.env.MONGODB_URI || 'mongodb://admin:strong_password_123@mongodb:27017/meemee?authSource=admin'),
        MongooseModule.forFeature([{ name: Generation.name, schema: GenerationSchema }])
    ],
    controllers: [GenerationController], // Добавьте контроллер здесь
    providers: [
        GenerationService,
        QueueService,
        Veo3Service,
        RedisService
    ],
    exports: [
        GenerationService,
        QueueService,
        Veo3Service,
        RedisService
    ]
})
export class GenerationModule {}