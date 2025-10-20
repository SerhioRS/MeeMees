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
                `Выберите пакет и способ оплаты:\n\n` +
                `💎 1 генерация\n` +
                `💎 10 генераций (скидка)\n` +
                `💎 100 генераций (скидка)\n` +
                `💎 300 генераций (макс. скидка)\n\n` +
                `После оплаты генерации будут добавлены в ваш баланс автоматически.`;

            const keyboard = [
                [
                    Markup.button.callback('1 ген', 'payment_stars_pkg_1'),
                    Markup.button.callback('10 ген', 'payment_stars_pkg_10')
                ],
                [
                    Markup.button.callback('100 ген', 'payment_stars_pkg_100'),
                    Markup.button.callback('300 ген', 'payment_stars_pkg_300')
                ],
                [Markup.button.callback('💳 Карта', 'payment_card')],
                [Markup.button.callback('₿ Крипто', 'payment_crypto')],
                [Markup.button.callback('🏠 Главное меню', 'main_menu')]
            ];

            await ctx.reply(message, Markup.inlineKeyboard(keyboard));

        } catch (error) {
            console.log('Error in BuyQuotaCommand:', error);
            await ctx.reply('❌ Произошла ошибка. Попробуйте позже.');
        }
    }
}
