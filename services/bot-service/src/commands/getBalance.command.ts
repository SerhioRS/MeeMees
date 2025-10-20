import { ICommandInterface } from './iCommand.interface';
import { Markup } from 'telegraf';
import axios from 'axios';

export class GetBalanceCommand implements ICommandInterface {
    private readonly userServiceUrl: string;

    constructor() {
        this.userServiceUrl = process.env.USER_SERVICE_URL || 'http://user-service:3001';
    }

    public async inject(ctx: any): Promise<void> {
        try {
            const telegramId = ctx.from?.id;

            if (!telegramId) {
                await ctx.reply('❌ Не удалось определить ваш ID');
                return;
            }

            // Получаем баланс пользователя
            const response = await axios.get(`${this.userServiceUrl}/users/${telegramId}/balance`);
            const balance = response.data;

            const freeQuota = balance.freeQuota || 0;
            const paidQuota = balance.paidQuota || 0;
            const totalQuota = freeQuota + paidQuota;

            let message = `💰 Ваш баланс:\n\n`;
            message += `🎁 Бесплатные генерации: ${freeQuota}\n`;
            message += `💳 Платные генерации: ${paidQuota}\n`;
            message += `📊 Всего доступно: ${totalQuota}\n\n`;

            if (totalQuota === 0) {
                message += `❌ У вас нет доступных генераций.\n`;
                message += `💳 Приобретите дополнительные, чтобы создавать видео.`;
            } else if (totalQuota <= 3) {
                message += `⚠️ Осталось мало генераций.\n`;
                message += `💳 Рекомендуем пополнить баланс.`;
            } else {
                message += `✅ Отличный запас генераций!\n`;
                message += `🎬 Создавайте больше крутых видео.`;
            }

            await ctx.reply(
                message,
                Markup.inlineKeyboard([
                    [Markup.button.callback('💳 Купить генерации', 'buy_quota')],
                    [Markup.button.callback('🎬 Создать видео', 'show_memes')],
                    [Markup.button.callback('🏠 Главное меню', 'main_menu')]
                ])
            );

        } catch (error) {
            console.log('Error getting balance:', error);
            await ctx.reply(
                '❌ Не удалось получить информацию о балансе.',
                Markup.inlineKeyboard([
                    [Markup.button.callback('🔄 Попробовать снова', 'show_balance')],
                    [Markup.button.callback('🏠 Главное меню', 'main_menu')]
                ])
            );
        }
    }
}