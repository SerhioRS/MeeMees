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

            const utm = {
                source: process.env.REF_UTM_SOURCE || 'tg-bot',
                campaign: process.env.REF_UTM_CAMPAIGN || 'default',
                medium: process.env.REF_UTM_MEDIUM || 'organic'
            };
            const utmEncoded = Buffer.from(JSON.stringify(utm)).toString('base64');
            const payload = `ref_${telegramId}__utm_${utmEncoded}`;
            const referralLink = `https://t.me/${process.env.BOT_USERNAME || 'MeemMeeDemonstration_bot'}?start=${payload}`;
            
            const message = `👥 Приведи друга за бонус\n\n` +
                `🎁 Приведите друга и получите:\n` +
                `• 1 бесплатную генерацию для вас\n` +
                `• 1 бесплатную генерацию для друга\n\n` +
                `📱 Ваша реферальная ссылка:\n` +
                `\`${referralLink}\`\n\n` +
                `💡 Просто поделитесь этой ссылкой с друзьями!`;

            const keyboard = [
                [Markup.button.url('📤 Поделиться ссылкой', `https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent('Привет! Попробуй создать мем-видео в MeeMee! 🎬')}`)],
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
