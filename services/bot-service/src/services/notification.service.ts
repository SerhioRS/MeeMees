import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from './redis.service';
import { Telegraf } from 'telegraf';
import { ISuccessNotification, IErrorNotification, INotification } from '../interfaces/notification.interface';

@Injectable()
export class NotificationService {
    private readonly logger = new Logger(NotificationService.name);
    private bot: Telegraf;

    constructor(private readonly redisService: RedisService) {}

    setBotInstance(bot: Telegraf): void {
        this.bot = bot;
    }

    async startNotificationProcessing(): Promise<void> {
        this.logger.log('📱 Starting notification processing...');

        setInterval(async () => {
            await this.processNotifications();
        }, 5000); // Проверяем каждые 5 секунд
    }

    private async processNotifications(): Promise<void> {
        try {
            // Ищем все ключи уведомлений
            const notificationKeys = await this.redisService.keys('notification:*');

            for (const key of notificationKeys) {
                await this.processNotification(key);
            }
        } catch (error) {
            this.logger.error('Error processing notifications:', error);
        }
    }

    private async processNotification(key: string): Promise<void> {
        try {
            const notificationData = await this.redisService.getJson<INotification>(key);

            if (!notificationData) {
                await this.redisService.del(key);
                return;
            }

            const userId = key.split(':')[1];

            if (notificationData.type === 'generation_success') {
                await this.handleSuccessNotification(parseInt(userId), notificationData as ISuccessNotification);
            } else if (notificationData.type === 'generation_error') {
                await this.handleErrorNotification(parseInt(userId), notificationData as IErrorNotification);
            }

            // Удаляем обработанное уведомление
            await this.redisService.del(key);

        } catch (error) {
            this.logger.error(`Error processing notification ${key}:`, error);
        }
    }

    private async handleSuccessNotification(userId: number, data: ISuccessNotification): Promise<void> {
        try {
            this.logger.log(`📹 Sending video to user ${userId}: ${data.videoUrl}`);

            await this.bot.telegram.sendMessage(
                userId,
                `🎉 Ваше видео готово!\n\n` +
                `📹 Заголовок: ${data.name || 'Мем видео'}\n` +
                `⏱ Длительность: 8 секунд\n\n` +
                `⬇️ Скачивайте и делитесь с друзьями!`
            );

            // Отправляем видео
            await this.bot.telegram.sendVideo(
                userId,
                data.videoUrl,
                {
                    caption: '🎬 Ваш сгенерированный мем\n#мем #видео #генерация',
                    reply_markup: {
                        inline_keyboard: [
                            [
                                { text: '🔄 Создать еще', callback_data: 'show_memes' },
                                { text: '💳 Баланс', callback_data: 'show_balance' }
                            ],
                            [
                                { text: '🏠 Главное меню', callback_data: 'main_menu' }
                            ]
                        ]
                    }
                }
            );

            this.logger.log(`✅ Video sent to user ${userId}`);

        } catch (error) {
            this.logger.error(`Failed to send video to user ${userId}:`, error);

            // Если не удалось отправить видео, отправляем хотя бы сообщение с ссылкой
            try {
                await this.bot.telegram.sendMessage(
                    userId,
                    `🎉 Ваше видео готово!\n\n` +
                    `📹 Ссылка для скачивания: ${data.videoUrl}\n\n` +
                    `⚠️ Если видео не отображается, скопируйте ссылку и откройте в браузере.`
                );
            } catch (fallbackError) {
                this.logger.error(`Fallback message also failed for user ${userId}:`, fallbackError);
            }
        }
    }

    private async handleErrorNotification(userId: number, data: IErrorNotification): Promise<void> {
        try {
            this.logger.log(`❌ Sending error notification to user ${userId}`);

            await this.bot.telegram.sendMessage(
                userId,
                `😔 К сожалению, при генерации видео произошла ошибка.\n\n` +
                `📋 Описание: ${data.errorMessage || 'Неизвестная ошибка'}\n\n` +
                `🔄 Мы вернули вашу квоту. Попробуйте снова или обратитесь в поддержку.`,
                {
                    reply_markup: {
                        inline_keyboard: [
                            [
                                { text: '🔄 Попробовать снова', callback_data: 'show_memes' },
                                { text: '💳 Проверить баланс', callback_data: 'show_balance' }
                            ],
                            [
                                { text: '📞 Поддержка', url: 'https://t.me/meemee_support' },
                                { text: '🏠 Главное меню', callback_data: 'main_menu' }
                            ]
                        ]
                    }
                }
            );

        } catch (error) {
            this.logger.error(`Failed to send error notification to user ${userId}:`, error);
        }
    }
}