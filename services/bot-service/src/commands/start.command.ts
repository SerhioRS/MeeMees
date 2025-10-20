import { ICommandInterface } from './iCommand.interface'
import { Markup } from 'telegraf';
import {UserService} from '../services/user.service'
import { IUser, ICreateUser } from '../interfaces/user.interface';

interface IKeyboardButton {
    text: string;
    callback: string;
    type?: 'default' | 'primary' | 'danger';
}

export class StartCommand implements ICommandInterface  {

    private welcomeMessage:string
    private keyboard: IKeyboardButton[];
    private readonly userService: UserService;

    constructor() {
        this.welcomeMessage = '🎬 Добро пожаловать в MeeMee!';
        this.userService = new UserService();
        this.keyboard = [
            {text: '📹 Доступные мемы', type: 'primary', callback: 'show_memes'},
            {text: '💳 Купить видео', type: 'default', callback: 'buy_quota'},
            {text: '👥 Приведи друга за бонус', type: 'default', callback: 'referral'},
            {text: 'ℹ️ О проекте MeeMee', type: 'default', callback: 'about'},
            {text: '💰 Баланс', type: 'default', callback: 'show_balance'}
        ];
    }


    public async inject(ctx: any){
        const isNewUser = await this.createUser(ctx);

        // Обрабатываем реферал ТОЛЬКО для новых пользователей
        if (isNewUser) {
            await this.handleReferral(ctx);
        } else {
            // Для существующих пользователей просто показываем меню
            console.log(`Existing user ${ctx.from.id} started bot`);
        }

        const inlineKeyboard = this.keyboard.map(button =>
            [Markup.button.callback(button.text, button.callback)]
        );

        await ctx.reply(this.welcomeMessage, Markup.inlineKeyboard(inlineKeyboard));
    }

    private async createUser(ctx: any): Promise<boolean> {
        try {
            const userData: ICreateUser = {
                telegramId: ctx.from!.id,
                username: ctx.from!.username,
                firstName: ctx.from!.first_name,
                lastName: ctx.from!.last_name
            };

            const existingUser = await this.userService.getUser(ctx.from!.id);

            // Если пользователь уже существует - возвращаем false
            if (existingUser) {
                return false;
            }

            // Создаем нового пользователя
            const newUser: IUser = await this.userService.createUser(userData);
            return true;

        } catch (error) {
            console.log('Error in createUser:', error);
            return false;
        }
    }

    private async handleReferral(ctx: any): Promise<void> {
        try {
            const startPayload = ctx.startPayload;

            if (startPayload && startPayload.startsWith('ref_')) {
                const referrerId = parseInt(startPayload.replace('ref_', ''));
                const currentUserId = ctx.from.id;

                if (referrerId !== currentUserId) {
                    await this.processReferral(referrerId, currentUserId);

                    // Уведомляем нового пользователя о бонусе
                    await ctx.reply(
                        '🎉 Вы получили +1 бесплатную генерацию за переход по реферальной ссылке!',
                        Markup.inlineKeyboard([
                            [Markup.button.callback('🎬 Создать видео', 'show_memes')]
                        ])
                    );
                }
            }
        } catch (error) {
            console.log('Error handling referral:', error);
        }
    }

    private async processReferral(referrerId: number, newUserId: number): Promise<void> {
        try {
            const result = await this.userService.addReferral(referrerId, newUserId);

            if (result.success) {
                console.log(`Referral processed successfully: ${referrerId} -> ${newUserId}`);

                // Можно отправить уведомление рефереру
                await this.notifyReferrer(referrerId, newUserId);
            } else {
                console.log(`Referral failed: ${result.message}`);
            }
        } catch (error) {
            console.log('Error processing referral:', error);
        }
    }

    private async notifyReferrer(referrerId: number, newUserId: number): Promise<void> {
        try {
            // Здесь можно отправить уведомление рефереру через бота
            // что его реферальная ссылка сработала
            console.log(`Referrer ${referrerId} should be notified about new user ${newUserId}`);

            // Если у вас есть доступ к боту, можно отправить сообщение:
            // await bot.telegram.sendMessage(referrerId,
            //     '🎉 По вашей ссылке зарегистрировался новый пользователь! Вы получили +1 бесплатную генерацию.'
            // );
        } catch (error) {
            console.log('Error notifying referrer:', error);
        }
    }


}