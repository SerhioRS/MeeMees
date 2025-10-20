import {Telegraf} from 'telegraf'
import {StartCommand} from './commands/start.command'
import {GetBalanceCommand} from './commands/getBalance.command'
import {ShowMemesCommand} from './commands/showMemes.command'
import {BuyQuotaCommand} from './commands/buyQuota.command'
import {ReferralCommand} from './commands/referral.command'
import {AboutCommand} from './commands/about.command'
import {GenerateMemeCommand} from './commands/generateMeme.command'
export class BotService {
    private bot: Telegraf;
    private commands: any;

    constructor() {
        this.bot = new Telegraf(process.env.BOT_TOKEN);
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