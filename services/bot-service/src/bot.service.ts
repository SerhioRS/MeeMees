import {Telegraf} from 'telegraf'
import {StartCommand} from './commands/start.command'
import {GetBalanceCommand} from './commands/getBalance.command'
import {ShowMemesCommand} from './commands/showMemes.command'
import {BuyQuotaCommand} from './commands/buyQuota.command'
import {ReferralCommand} from './commands/referral.command'
import {AboutCommand} from './commands/about.command'
import {GenerateMemeCommand} from './commands/generateMeme.command'
import { PaymentClientService, calculatePackagePrice } from './services/payment.service'
import { UserService as UserApi } from './services/user.service'
export class BotService {
    private bot: Telegraf;
    private commands: any;
    private paymentClient: PaymentClientService;
    private userApi: UserApi;

    constructor() {
        this.bot = new Telegraf(process.env.BOT_TOKEN);
        this.paymentClient = new PaymentClientService();
        this.userApi = new UserApi();
        this.commands = [
            {
                command: 'show_balance',
                callback: (ctx: any)=>{(new GetBalanceCommand()).inject(ctx)}
            },
            {
                command: 'show_memes',
                callback: (ctx: any)=>{(new ShowMemesCommand()).inject(ctx)}
            },
            {
                command: 'buy_quota',
                callback: (ctx: any)=>{(new BuyQuotaCommand()).inject(ctx)}
            },
            {
                command: 'referral',
                callback: (ctx: any)=>{(new ReferralCommand()).inject(ctx)}
            },
            {
                command: 'about',
                callback: (ctx: any)=>{(new AboutCommand()).inject(ctx)}
            }

        ]
        this.setupHandlers()
    }

    private setupHandlers(): void {
        this.bot.start((ctx):void => {(new StartCommand).inject(ctx)});

        this.commands.forEach((command: any) => {
            this.bot.action(command.command, async (ctx) => {
                await ctx.answerCbQuery();
                await command.callback(ctx)
            })
        })

        // Обработчик для мемов
        this.bot.action(/^meme_[^_]+$/, async (ctx) => {
            await ctx.answerCbQuery();
            await (new GenerateMemeCommand()).inject(ctx);
        });

        // Обработчик для страниц мемов
        this.bot.action(/^memes_page_/, async (ctx) => {
            await ctx.answerCbQuery();
            await (new ShowMemesCommand()).inject(ctx);
        });

        // Обработчик для платежей
        this.bot.action(/^payment_/, async (ctx) => {
            await ctx.answerCbQuery();
            await (new BuyQuotaCommand()).inject(ctx);
        });

        // Stars package selection
        this.bot.action(/^payment_stars_pkg_/, async (ctx) => {
            await ctx.answerCbQuery();
            const data = (ctx.callbackQuery as any).data;
            const qty = parseInt(data.replace('payment_stars_pkg_', ''));
            const amountStarsPerGen = parseInt(process.env.STARS_PER_GEN || '100', 10);
            const discounts: Record<number, number> = { 10: 0.17, 100: 0.33, 300: 0.4 };
            const discount = discounts[qty] || 0;
            const stars = Math.round(amountStarsPerGen * qty * (1 - discount));
            const userId = ctx.from?.id;
            try {
                const user = await this.userApi.getUser(userId);
                const payment = await this.paymentClient.createPayment({
                    userId,
                    amount: stars,
                    currency: 'stars',
                    paymentMethod: 'stars',
                    quotaAmount: qty,
                    referrerId: user?.referrerId,
                    utm: user?.utm,
                });
                await ctx.reply(
                    `⭐ Оформление покупки\n\nПакет: ${qty} генераций\nСтоимость: ${stars} Stars\n\nID оплаты: ${payment.paymentId}\nПосле оплаты через Telegram Stars дождитесь подтверждения.`,
                );
            } catch (e) {
                await ctx.reply('❌ Не удалось создать оплату. Попробуйте позже.');
            }
        });

        // Обработчик для выбора пола
        this.bot.action(/^gender_/, async (ctx) => {
            await ctx.answerCbQuery();
            const generateCommand = new GenerateMemeCommand();
            const data = (ctx.callbackQuery as any).data.replace('gender_', '');
            const [name, gender] = data.split('_');
            await generateCommand.handleGenderSelection(ctx, name, gender);
        });

        // Обработчик для подтверждения генерации
        this.bot.action(/^confirm_/, async (ctx) => {
            await ctx.answerCbQuery();
            const generateCommand = new GenerateMemeCommand();
            const data = (ctx.callbackQuery as any).data.replace('confirm_', '');
            const [name, gender] = data.split('_');
            // Здесь нужно получить memeId из состояния пользователя
            // Пока используем заглушку
            await generateCommand.handleConfirmation(ctx, name, gender, 'mama-taxi');
        });

        // Обработчик для возврата в главное меню
        this.bot.action('main_menu', async (ctx) => {
            await ctx.answerCbQuery();
            await (new StartCommand()).inject(ctx);
        });

        this.bot.action(/.*/, async (ctx) => {
            await ctx.answerCbQuery('❌ Неизвестная команда');
        });
    }

    public async start(){
        try {
            await this.bot.launch();
            console.log('bot is started successfully');
        }catch (ex) {
            console.log('bot can not started \n err -> ', ex);
        }
    }

}