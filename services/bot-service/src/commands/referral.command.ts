import { ICommandInterface } from './iCommand.interface';
import { Markup } from 'telegraf';

export class ReferralCommand implements ICommandInterface {

    public async inject(ctx: any): Promise<void> {
        try {
            const telegramId = ctx.from?.id;

            if (!telegramId) {
                await ctx.reply('❌ Не удалось определить ваш ID');
                return;
            }

            await ctx.sendChatAction('typing');

            const referralLink = `https://t.me/${process.env.BOT_USERNAME || 'MeemMeeDemonstration_bot'}?start=ref_${telegramId}`;

            const message = `👥 Приведи друга за бонус\n\n` +
                `🎁 Приведите друга и получите:\n` +
                `• 1 бесплатную генерацию для вас\n` +
                `• 1 бесплатную генерацию для друга\n\n` +
                `📱 Ваша реферальная ссылка:\n` +
                `\`${referralLink}\`\n\n` +
                `💡 Бонус работает только для новых пользователей!`;

            const keyboard = [
                [Markup.button.url('📤 Поделиться ссылкой', `https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent('Привет! Попробуй создать мем-видео в MeeMee! 🎬 Получи бесплатную генерацию!')}`)],
                [Markup.button.callback('🏠 Главное меню', 'main_menu')]
            ];

            await ctx.reply(message, {
                reply_markup: Markup.inlineKeyboard(keyboard).reply_markup,
                parse_mode: 'Markdown'
            });

        } catch (error) {
            console.log('Error in ReferralCommand:', error);
            await ctx.reply('❌ Произошла ошибка. Попробуйте позже.');
        }
    }
}
