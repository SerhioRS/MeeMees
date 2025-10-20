import { Telegraf } from 'telegraf'
import { StartCommand } from './commands/start.command'
import { GetBalanceCommand } from './commands/getBalance.command'
import { ShowMemesCommand } from './commands/showMemes.command'
import { BuyQuotaCommand } from './commands/buyQuota.command'
import { ReferralCommand } from './commands/referral.command'
import { AboutCommand } from './commands/about.command'
import { GenerateMemeCommand } from './commands/generateMeme.command'
import { RedisService } from './services/redis.service'
import { UserStateService } from './services/userState.service'
import { NotificationService } from './services/notification.service'

export class BotService {
    private bot: Telegraf;
    private commands: any;
    private redisService: RedisService;
    private userStateService: UserStateService;
    private notificationService: NotificationService;

    constructor() {
        this.bot = new Telegraf(process.env.BOT_TOKEN);
        this.redisService = new RedisService();
        this.userStateService = new UserStateService(this.redisService);
        this.notificationService = new NotificationService(this.redisService);

        // Устанавливаем экземпляр бота в notification service
        this.notificationService.setBotInstance(this.bot);

        this.commands = [
            {
                command: 'show_balance',
                callback: (ctx: any) => { (new GetBalanceCommand()).inject(ctx) }
            },
            {
                command: 'show_memes',
                callback: (ctx: any) => { (new ShowMemesCommand()).inject(ctx) }
            },
            {
                command: 'buy_quota',
                callback: (ctx: any) => { (new BuyQuotaCommand()).inject(ctx) }
            },
            {
                command: 'referral',
                callback: (ctx: any) => { (new ReferralCommand()).inject(ctx) }
            },
            {
                command: 'about',
                callback: (ctx: any) => { (new AboutCommand()).inject(ctx) }
            }
        ]
        this.setupHandlers()
    }

    private setupHandlers(): void {
        this.bot.start((ctx): void => { (new StartCommand).inject(ctx) });

        this.commands.forEach((command: any) => {
            this.bot.action(command.command, async (ctx) => {
                await ctx.answerCbQuery();
                await command.callback(ctx)
            })
        })

        // Обработчик для мемов
        this.bot.action(/^meme_[^_]+$/, async (ctx) => {
            await ctx.answerCbQuery();
            const command = new GenerateMemeCommand();
            command.setUserStateService(this.userStateService);
            await command.inject(ctx);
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
            const command = new GenerateMemeCommand();
            command.setUserStateService(this.userStateService);
            const data = (ctx.callbackQuery as any).data.replace('gender_', '');
            const [name, gender] = data.split('_');
            await command.handleGenderSelection(ctx, name, gender);
        });

        // Обработчик для подтверждения генерации
        this.bot.action(/^confirm_/, async (ctx) => {
            await ctx.answerCbQuery();
            const command = new GenerateMemeCommand();
            command.setUserStateService(this.userStateService);
            const data = (ctx.callbackQuery as any).data.replace('confirm_', '');
            const [name, gender] = data.split('_');
            await command.handleConfirmation(ctx, name, gender);
        });

        this.bot.action('main_menu', async (ctx) => {
            await ctx.answerCbQuery();
            await (new StartCommand()).inject(ctx);
        });

        // Обработчик текстовых сообщений
        this.bot.on('text', async (ctx) => {
            await this.handleTextMessage(ctx);
        });

        this.bot.action(/.*/, async (ctx) => {
            await ctx.answerCbQuery('❌ Неизвестная команда');
        });
    }

    private async handleTextMessage(ctx: any): Promise<void> {
        try {
            const telegramId = ctx.from?.id;
            const text = ctx.message.text.trim();

            if (!telegramId) return;

            // Проверяем, находится ли пользователь в процессе ввода имени
            const userState = await this.userStateService.getUserState(telegramId);

            if (userState && userState.step === 'name') {
                const command = new GenerateMemeCommand();
                command.setUserStateService(this.userStateService);
                await command.handleNameInput(ctx, text);
            } else {
                // Если не в процессе генерации, показываем главное меню
                await (new StartCommand()).inject(ctx);
            }
        } catch (error) {
            console.log('Error handling text message:', error);
            await ctx.reply('❌ Произошла ошибка. Попробуйте позже.');
        }
    }

    public async start() {
        try {
            await this.bot.launch();
            console.log('✅ Bot is started successfully');

            // Запускаем обработку уведомлений
            await this.notificationService.startNotificationProcessing();
            console.log('✅ Notification processing started');

            // Проверяем подключение к Redis
            if (this.redisService.getConnectionStatus()) {
                console.log('✅ Redis connection established');
            } else {
                console.log('⚠️ Redis connection not available');
            }
        } catch (ex) {
            console.log('❌ Bot can not started \n err -> ', ex);
        }
    }

    public async stop() {
        await this.bot.stop();
        await this.redisService.disconnect();
        console.log('🔴 Bot stopped');
    }
}