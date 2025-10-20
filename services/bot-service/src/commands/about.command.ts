import { ICommandInterface } from './iCommand.interface';
import { Markup } from 'telegraf';

export class AboutCommand implements ICommandInterface {
    
    public async inject(ctx: any): Promise<void> {
        try {
            await ctx.sendChatAction('typing');

            const message = `ℹ️ О проекте MeeMee\n\n` +
                `🎬 MeeMee — это бот для создания вирусных мем-видео с помощью ИИ!\n\n` +
                `✨ Возможности:\n` +
                `• Генерация персонализированных мем-видео\n` +
                `• Различные шаблоны и пресеты\n` +
                `• Высокое качество видео\n` +
                `• Быстрая обработка\n\n` +
                `💡 Как это работает:\n` +
                `1. Выберите мем-шаблон\n` +
                `2. Введите имя персонажа\n` +
                `3. Выберите пол\n` +
                `4. Получите готовое видео!\n\n` +
                `🎁 Получите бесплатную генерацию при первом запуске!`;

            const keyboard = [
                [Markup.button.url('📺 YouTube канал', 'https://youtube.com/@meemee')],
                [Markup.button.url('❓ FAQ и поддержка', 'https://t.me/meemee_support')],
                [Markup.button.callback('🏠 Главное меню', 'main_menu')]
            ];

            await ctx.reply(message, Markup.inlineKeyboard(keyboard));

        } catch (error) {
            console.log('Error in AboutCommand:', error);
            await ctx.reply('❌ Произошла ошибка. Попробуйте позже.');
        }
    }
}
