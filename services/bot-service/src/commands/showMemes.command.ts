import { ICommandInterface } from './iCommand.interface';
import { Markup } from 'telegraf';
import axios from 'axios';

type MemeStatus = 'active' | 'soon' | 'hidden';

interface IMeme {
    id: string;
    name: string;
    prompt: string;
    coverImage: string;
    status: MemeStatus;
}

export class ShowMemesCommand implements ICommandInterface {
    private readonly memeServiceUrl: string;
    private readonly defaultLimit: number = 10;

    constructor() {
        this.memeServiceUrl = process.env.MEME_SERVICE_URL || 'http://meme-service:3002';
    }

    private async getMemes(page: number = 1, limit: number = this.defaultLimit): Promise<IMeme[]> {
        const pageNum = Number(page) || 1;
        const limitNum = Number(limit) || this.defaultLimit;

        try {
            const response = await axios.get(`${this.memeServiceUrl}/memes?page=${pageNum}&limit=${limitNum}`);
            return response.data;
        } catch (error) {
            console.error('Error fetching memes:', error);
            return [];
        }
    }

    private createKeyboard(memes: IMeme[], page: number, limit: number = this.defaultLimit): any[] {
        const keyboard: any[] = [];

        for (const meme of memes) {
            const label = meme.status === 'soon' ? `${meme.name} (скоро)` : meme.name;
            keyboard.push([Markup.button.callback(label, `meme_${meme.id}`)]);
        }

        const navButtons: any[] = [];
        if (page > 1) {
            navButtons.push(Markup.button.callback('⬅️ Назад', `memes_page_${page - 1}`));
        }
        navButtons.push(Markup.button.callback('🏠 Главное меню', 'main_menu'));
        if (memes.length === limit) {
            navButtons.push(Markup.button.callback('➡️ Далее', `memes_page_${page + 1}`));
        }

        if (navButtons.length > 0) {
            keyboard.push(navButtons);
        }

        // Гарантируем, что каждая строка — массив кнопок
        return keyboard.map(row => Array.isArray(row) ? row : [row]);
    }

    private formatMessage(memes: IMeme[], page: number): string {
        let message = `📹 Доступные мемы (страница ${page}):\n\n`;

        for (const meme of memes) {
            if (meme.status === 'active') {
                message += `✅ ${meme.name}\n`;
            } else if (meme.status === 'soon') {
                message += `⏳ ${meme.name} (скоро)\n`;
            }
        }

        message += `\nВыберите мем для генерации видео:`;
        return message;
    }

    public async inject(ctx: any): Promise<void> {
        try {
            const telegramId = ctx.from?.id;
            if (!telegramId) {
                await ctx.reply('❌ Не удалось определить ваш ID');
                return;
            }

            await ctx.sendChatAction('typing');

            // Получаем текущую страницу из callback_data
            let page = 1;
            if (ctx.callbackQuery?.data) {
                const pageMatch = ctx.callbackQuery.data.match(/memes_page_(\d+)/);
                if (pageMatch) {
                    page = parseInt(pageMatch[1], 10);
                    if (isNaN(page) || page < 1) page = 1;
                }
            }

            const memes = await this.getMemes(page, this.defaultLimit);

            if (memes.length === 0) {
                await ctx.reply('📭 Мемы временно недоступны. Попробуйте позже.');
                return;
            }

            const message = this.formatMessage(memes, page);
            const keyboard = this.createKeyboard(memes, page, this.defaultLimit);

            await ctx.reply(message, Markup.inlineKeyboard(keyboard));
        } catch (error) {
            console.error('Error in ShowMemesCommand:', error);
            await ctx.reply('❌ Произошла ошибка при загрузке мемов. Попробуйте позже.');
        }
    }
}
