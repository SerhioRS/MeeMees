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

    private async createUser(ctx: any): Promise<IUser | null> {
        try {
            const userData: ICreateUser = {
                telegramId: ctx.from!.id,
                username: ctx.from!.username,
                firstName: ctx.from!.first_name,
                lastName: ctx.from!.last_name
            };

            const newUser: IUser = await this.userService.createUser(userData);
            return newUser;

        } catch (error) {
            console.log('Error creating user:', error);
            return null;
        }
    }

    public async inject(ctx: any){
        const user = await this.createUser(ctx);

        await this.handleReferral(ctx);

        const inlineKeyboard = this.keyboard.map(button =>
            [Markup.button.callback(button.text, button.callback)]
        );

        ctx.reply(this.welcomeMessage, Markup.inlineKeyboard(inlineKeyboard))
    }

    private async handleReferral(ctx: any): Promise<void> {
        try {
            const startPayload = ctx.startPayload;
            
            if (startPayload && startPayload.startsWith('ref_')) {
                const rest = startPayload.replace('ref_', '');
                const parts = rest.split('__utm_');
                const refIdStr = parts[0];
                let utm: any = undefined;
                if (parts[1]) {
                    try {
                        utm = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf-8'));
                    } catch (_) {}
                }
                const referrerId = parseInt(refIdStr);
                const currentUserId = ctx.from.id;

                if (referrerId && referrerId !== currentUserId) {
                    await this.processReferral(referrerId, currentUserId);
                    // persist attribution on user-profile
                    await this.userService.setReferrerAndUtm(currentUserId, referrerId, utm);
                }
            }
        } catch (error) {
            console.log('Error handling referral:', error);
        }
    }

    private async processReferral(referrerId: number, newUserId: number): Promise<void> {
        try {
            // Даем бонус рефереру
            await this.userService.addReferral(referrerId, newUserId);
            
            // Даем бесплатную генерацию новому пользователю
            await this.userService.addFreeQuota(newUserId, 1);
            
            console.log(`Referral processed: ${referrerId} -> ${newUserId}`);
        } catch (error) {
            console.log('Error processing referral:', error);
        }
    }

}