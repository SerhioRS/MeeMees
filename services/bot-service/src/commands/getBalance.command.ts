import { ICommandInterface } from './iCommand.interface';
import { UserService } from '../services/user.service';
export class GetBalanceCommand implements ICommandInterface{
    private readonly userService: UserService;
    public constructor() {
        this.userService = new UserService();
    }

    private async getUserBalance(telegramId: number){
        try{
            const balance = await this.userService.getUserBalance(telegramId);
            return balance;
        }catch (error){
            return { freeQuota: 0, paidQuota: 0 };
        }
    }

    private formatMessage(balance: {freeQuota: number, paidQuota: number}): string {
        return `💰 Ваш баланс:\n\n` +
                `🎁 Бесплатные генерации: ${balance.freeQuota}\n` +
                `💎 Платные генерации: ${balance.paidQuota}\n\n`;
    }

   public async inject(ctx: any){
        try{
            const telegramId = ctx.from?.id;

            if(!telegramId){
                await ctx.reply('❌ Не удалось определить ваш ID');
                return;
            }
            await ctx.sendChatAction('typing');

            const balance = await this.getUserBalance(telegramId);

            const message: string = this.formatMessage(balance);

            await ctx.reply(message);

        }catch (error){
            console.log('Error in GetBalanceCommand:', error);
            await ctx.reply('❌ Произошла ошибка при получении баланса. Попробуйте позже.');
        }
    }
}