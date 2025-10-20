import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Generation } from '../schemas/generation.schema';
import { Veo3Service } from './veo3.service';
import { GenerationService } from './generation.service';
import { RedisService } from './redis.service';

@Injectable()
export class QueueService {
    private readonly logger = new Logger(QueueService.name);
    private isProcessing = false;

    constructor(
        @InjectModel(Generation.name) private generationModel: Model<Generation>,
        private readonly veo3Service: Veo3Service,
        private readonly generationService: GenerationService,
        private readonly redisService: RedisService,
    ) {}

    async startProcessing(): Promise<void> {
        if (this.isProcessing) {
            this.logger.warn('Queue processing already started');
            return;
        }

        this.isProcessing = true;
        this.logger.log('🚀 Starting generation queue processing...');

        // Запускаем обработку очереди в фоне
        this.processQueue().catch(error => {
            this.logger.error('Queue processing error:', error);
        });
    }

    private async processQueue(): Promise<void> {
        while (this.isProcessing) {
            try {
                // Получаем следующую генерацию из очереди
                const generations = await this.generationModel
                    .find({ status: 'queued' })
                    .sort({ createdAt: 1 })
                    .limit(1)
                    .exec();

                if (generations.length === 0) {
                    // Если очередь пуста, ждем 5 секунд
                    await this.delay(5000);
                    continue;
                }

                const generation = generations[0];
                await this.processGeneration(generation);

            } catch (error) {
                this.logger.error('Error in queue processing:', error);
                await this.delay(10000); // Ждем 10 секунд при ошибке
            }
        }
    }

    private async processGeneration(generation: any): Promise<void> {
        const generationId = generation._id.toString();
        
        try {
            this.logger.log(`🎬 Processing generation: ${generationId}`);

            // Обновляем статус на processing
            await this.generationModel.findByIdAndUpdate(generationId, {
                status: 'processing'
            });

            // Получаем информацию о меме через API
            // Пока используем заглушку, так как MemeService находится в другом сервисе
            const meme = { prompt: 'Create a funny meme video with ${name} as ${gender} character' };
            
            if (!meme) {
                throw new Error(`Meme not found: ${generation.memeId}`);
            }

            // Строим промпт
            const prompt = this.veo3Service.buildPrompt(
                meme.prompt,
                generation.name,
                generation.gender
            );

            this.logger.log(`📝 Generated prompt for ${generation.name}: ${prompt}`);

            // Генерируем видео
            const videoUrl = await this.veo3Service.generateVideo(prompt);

            // Обновляем генерацию с результатом
            await this.generationModel.findByIdAndUpdate(generationId, {
                status: 'done',
                videoUrl: videoUrl
            });

            // Уведомляем пользователя
            await this.notifyUser(generation.userId, videoUrl, generation.name);

            this.logger.log(`✅ Generation completed: ${generationId}`);

        } catch (error) {
            this.logger.error(`❌ Generation failed: ${generationId}`, error);

            // Обновляем статус на failed
            await this.generationModel.findByIdAndUpdate(generationId, {
                status: 'failed',
                errorMessage: error.message
            });

            // Возвращаем квоту пользователю
            await this.returnQuotaToUser(generation.userId);

            // Уведомляем пользователя об ошибке
            await this.notifyUserError(generation.userId, error.message);
        }
    }

    private async returnQuotaToUser(userId: number): Promise<void> {
        try {
            // Здесь нужно вызвать API user-service для возврата квоты
            // Пока просто логируем
            this.logger.log(`🔄 Returning quota to user: ${userId}`);
        } catch (error) {
            this.logger.error(`Failed to return quota to user ${userId}:`, error);
        }
    }

    private delay(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    async stopProcessing(): Promise<void> {
        this.isProcessing = false;
        this.logger.log('🛑 Queue processing stopped');
    }

    async getQueueStatus(): Promise<any> {
        const stats = await this.generationModel.aggregate([
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            }
        ]);

        return {
            processing: this.isProcessing,
            stats: stats
        };
    }

    private async notifyUser(userId: number, videoUrl: string, name: string): Promise<void> {
        try {
            const notificationData = {
                type: 'generation_success',
                videoUrl: videoUrl,
                name: name,
                timestamp: new Date().toISOString()
            };

            const success = await this.redisService.setJson(
                `notification:${userId}`,
                notificationData,
                3600
            );

            if (success) {
                this.logger.log(`📱 Success notification queued for user: ${userId}`);
            } else {
                this.logger.error(`❌ Failed to queue notification for user: ${userId}`);
            }
        } catch (error) {
            this.logger.error(`Failed to queue notification for user ${userId}:`, error);
        }
    }

    private async notifyUserError(userId: number, errorMessage: string): Promise<void> {
        try {
            const notificationData = {
                type: 'generation_error',
                errorMessage: errorMessage,
                timestamp: new Date().toISOString()
            };

            const success = await this.redisService.setJson(
                `notification:${userId}`,
                notificationData,
                3600
            );

            if (success) {
                this.logger.log(`📱 Error notification queued for user: ${userId}`);
            } else {
                this.logger.error(`❌ Failed to queue error notification for user: ${userId}`);
            }
        } catch (error) {
            this.logger.error(`Failed to queue error notification for user ${userId}:`, error);
        }
    }
}
