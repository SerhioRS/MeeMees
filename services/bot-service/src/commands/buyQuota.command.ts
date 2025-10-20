import { ICommandInterface } from './iCommand.interface';
import { Markup } from 'telegraf';

export class BuyQuotaCommand implements ICommandInterface {
    
    public async inject(ctx: any): Promise<void> {
        try {
            const telegramId = ctx.from?.id;
            
            if (!telegramId) {
                await ctx.reply('❌ Не удалось определить ваш ID');
                return;
            }

            await ctx.sendChatAction('typing');

            const message = `💳 Покупка видео-генераций\n\n` +
                `Выберите способ оплаты:\n\n` +
                `💎 1 генерация - 299₽\n` +
                `💎 10 генераций - 2,499₽ (скидка 17%)\n` +
                `💎 100 генераций - 19,999₽ (скидка 33%)\n` +
                `💎 300 генераций - 49,999₽ (скидка 45%)\n\n` +
                `После оплаты генерации будут добавлены в ваш баланс автоматически.`;

            const keyboard = [
                [Markup.button.callback('💳 Банковская карта', 'payment_card')],
                [Markup.button.callback('₿ Криптовалюта', 'payment_crypto')],
                [Markup.button.callback('⭐ Telegram Stars', 'payment_stars')],
                [Markup.button.callback('🏠 Главное меню', 'main_menu')]
            ];

            await ctx.reply(message, Markup.inlineKeyboard(keyboard));

        } catch (error) {
            console.log('Error in BuyQuotaCommand:', error);
            await ctx.reply('❌ Произошла ошибка. Попробуйте позже.');
        }
    }
}
