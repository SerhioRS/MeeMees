import { ICommandInterface } from './iCommand.interface';
import { Markup } from 'telegraf';
import axios from 'axios';

interface IUserState {
    step: 'name' | 'gender' | 'confirm';
    memeId?: string;
    name?: string;
    gender?: string;
}

export class GenerateMemeCommand implements ICommandInterface {
    private readonly userServiceUrl: string;
    private readonly generationServiceUrl: string;
    private readonly memeServiceUrl: string;

    constructor() {
        this.userServiceUrl = process.env.USER_SERVICE_URL || 'http://user-service:3001';
        this.generationServiceUrl = process.env.GENERATION_SERVICE_URL || 'http://generation-service:3004';
        this.memeServiceUrl = process.env.MEME_SERVICE_URL || 'http://meme-service:3002';
    }

    public async inject(ctx: any): Promise<void> {
        try {
            const telegramId = ctx.from?.id;
            
            if (!telegramId) {
                await ctx.reply('❌ Не удалось определить ваш ID');
                return;
            }

            // Извлекаем meme_id из callback_data
            const memeId = (ctx.callbackQuery as any)?.data?.replace('meme_', '');
            
            if (!memeId) {
                await ctx.reply('❌ Не удалось определить мем');
                return;
            }

            // Проверяем баланс пользователя
            const hasQuota = await this.checkUserQuota(telegramId);
            
            if (!hasQuota) {
                await ctx.reply(
                    '❌ У вас нет доступных генераций.\n\n' +
                    '💳 Купите дополнительные генерации или получите бесплатную при регистрации.',
                    Markup.inlineKeyboard([
                        [Markup.button.callback('💳 Купить генерации', 'buy_quota')],
                        [Markup.button.callback('🏠 Главное меню', 'main_menu')]
                    ])
                );
                return;
            }

            // Получаем информацию о меме
            const meme = await this.getMemeById(memeId);
            
            if (!meme) {
                await ctx.reply('❌ Мем не найден');
                return;
            }

            // Запрашиваем имя
            await ctx.reply(
                `📝 Введите имя для персонажа в меме "${meme.name}":\n\n` +
                `⚠️ Имя должно содержать только буквы и быть не длиннее 50 символов.\n` +
                `🚫 Не используйте нецензурные слова или оскорбления.`,
                Markup.inlineKeyboard([
                    [Markup.button.callback('❌ Отмена', 'main_menu')]
                ])
            );

            // Сохраняем состояние пользователя
            await this.saveUserState(telegramId, {
                step: 'name',
                memeId: memeId
            });

        } catch (error) {
            console.log('Error in GenerateMemeCommand:', error);
            await ctx.reply('❌ Произошла ошибка. Попробуйте позже.');
        }
    }

    private async checkUserQuota(telegramId: number): Promise<boolean> {
        try {
            const response = await axios.get(`${this.userServiceUrl}/users/${telegramId}/balance`);
            const balance = response.data;
            return balance.freeQuota > 0 || balance.paidQuota > 0;
        } catch (error) {
            console.log('Error checking quota:', error);
            return false;
        }
    }

    private async getMemeById(memeId: string): Promise<any> {
        try {
            const response = await axios.get(`${this.memeServiceUrl}/memes/${memeId}`);
            return response.data;
        } catch (error) {
            console.log('Error fetching meme:', error);
            return null;
        }
    }

    private async saveUserState(telegramId: number, state: IUserState): Promise<void> {
        // Здесь можно сохранить состояние в Redis или базе данных
        // Пока просто логируем
        console.log(`User ${telegramId} state:`, state);
    }

    private async createGeneration(telegramId: number, memeId: string, name: string, gender: string): Promise<string> {
        try {
            const response = await axios.post(`${this.generationServiceUrl}/generations`, {
                userId: telegramId,
                memeId: memeId,
                name: name,
                gender: gender,
                isFree: true // Пока всегда бесплатная
            });

            return response.data.id;
        } catch (error) {
            console.log('Error creating generation:', error);
            throw error;
        }
    }

    public async handleNameInput(ctx: any, name: string): Promise<void> {
        try {
            const telegramId = ctx.from?.id;
            
            // Валидация имени
            if (!this.validateName(name)) {
                await ctx.reply(
                    '❌ Некорректное имя!\n\n' +
                    '✅ Имя должно:\n' +
                    '• Содержать только буквы\n' +
                    '• Быть не длиннее 50 символов\n' +
                    '• Не содержать нецензурные слова\n\n' +
                    'Попробуйте еще раз:',
                    Markup.inlineKeyboard([
                        [Markup.button.callback('❌ Отмена', 'main_menu')]
                    ])
                );
                return;
            }

            // Запрашиваем пол
            await ctx.reply(
                `👤 Выберите пол для персонажа "${name}":`,
                Markup.inlineKeyboard([
                    [Markup.button.callback('👨 Мальчик', `gender_${name}_male`)],
                    [Markup.button.callback('👩 Девочка', `gender_${name}_female`)],
                    [Markup.button.callback('❌ Отмена', 'main_menu')]
                ])
            );

        } catch (error) {
            console.log('Error handling name input:', error);
            await ctx.reply('❌ Произошла ошибка. Попробуйте позже.');
        }
    }

    public async handleGenderSelection(ctx: any, name: string, gender: string): Promise<void> {
        try {
            const telegramId = ctx.from?.id;
            
            const genderText = gender === 'male' ? 'мальчик' : 'девочка';
            
            await ctx.reply(
                `✅ Подтвердите параметры генерации:\n\n` +
                `👤 Имя: ${name}\n` +
                `👤 Пол: ${genderText}\n\n` +
                `🎬 Готовы создать видео?`,
                Markup.inlineKeyboard([
                    [Markup.button.callback('✅ Начать генерацию', `confirm_${name}_${gender}`)],
                    [Markup.button.callback('❌ Отмена', 'main_menu')]
                ])
            );

        } catch (error) {
            console.log('Error handling gender selection:', error);
            await ctx.reply('❌ Произошла ошибка. Попробуйте позже.');
        }
    }

    public async handleConfirmation(ctx: any, name: string, gender: string, memeId: string): Promise<void> {
        try {
            const telegramId = ctx.from?.id;
            
            await ctx.reply('🎬 Запускаем генерацию видео...\n⏳ Ожидайте, это может занять несколько минут.');

            // Создаем генерацию
            const generationId = await this.createGeneration(telegramId, memeId, name, gender);
            
            // Списываем квоту
            await this.useUserQuota(telegramId);
            
            await ctx.reply(
                '✅ Генерация запущена!\n\n' +
                '📱 Вы получите уведомление когда видео будет готово.\n' +
                '⏱️ Обычно это занимает 2-5 минут.',
                Markup.inlineKeyboard([
                    [Markup.button.callback('🏠 Главное меню', 'main_menu')]
                ])
            );

        } catch (error) {
            console.log('Error handling confirmation:', error);
            await ctx.reply('❌ Произошла ошибка при запуске генерации. Попробуйте позже.');
        }
    }

    private validateName(name: string): boolean {
        if (!name || name.length === 0 || name.length > 50) {
            return false;
        }
        
        // Проверяем на наличие только букв
        const nameRegex = /^[a-zA-Zа-яА-Я\s]+$/;
        if (!nameRegex.test(name)) {
            return false;
        }
        
        // Здесь можно добавить проверку на нецензурные слова
        // const badWords = ['плохое', 'слово']; // Список запрещенных слов
        // return !badWords.some(word => name.toLowerCase().includes(word));
        
        return true;
    }

    private async useUserQuota(telegramId: number): Promise<void> {
        try {
            // Сначала пробуем использовать бесплатную квоту
            await axios.post(`${this.userServiceUrl}/users/${telegramId}/use-free-quota`);
        } catch (error) {
            // Если бесплатная квота закончилась, используем платную
            try {
                await axios.post(`${this.userServiceUrl}/users/${telegramId}/use-paid-quota`);
            } catch (paidError) {
                throw new Error('No quota available');
            }
        }
    }
}
