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

        // Обработчик для платежей и пакетов
        this.bot.action(/^payment_/, async (ctx) => {
            await ctx.answerCbQuery();
            await (new BuyQuotaCommand()).inject(ctx);
        });

        // Пользователь выбрал Stars -> предлагаем пакеты
        this.bot.action('payment_stars', async (ctx) => {
            await ctx.answerCbQuery();
            const keyboard = [
                [{ text: '⭐ 1 генерация', callback_data: 'stars_pkg_g1' }],
                [{ text: '⭐ 10 генераций (-15%)', callback_data: 'stars_pkg_g10' }],
                [{ text: '⭐ 100 генераций (-35%)', callback_data: 'stars_pkg_g100' }],
                [{ text: '⭐ 300 генераций (-45%)', callback_data: 'stars_pkg_g300' }],
                [{ text: '⬅️ Назад', callback_data: 'buy_quota' }]
            ];
            await ctx.reply('Выберите пакет генераций для оплаты через Telegram Stars:', { reply_markup: { inline_keyboard: keyboard } });
        });

        // Создание звёздного инвойса
        this.bot.action(/^stars_pkg_/, async (ctx) => {
            await ctx.answerCbQuery();
            const pkg = (ctx.callbackQuery as any).data.replace('stars_pkg_', '');
            const userId = ctx.from?.id;
            if (!userId) {
                await ctx.reply('Не удалось определить пользователя');
                return;
            }
            try {
                const axios = (await import('axios')).default;
                const paymentServiceUrl = process.env.PAYMENT_SERVICE_URL || 'http://payment-service:3003';
                const createResp = await axios.post(`${paymentServiceUrl}/payments`, {
                    userId,
                    amount: 0, // сервер рассчитает
                    currency: 'XTR',
                    paymentMethod: 'stars',
                    quotaAmount: 1, // будет перезаписано пакетом
                    packageId: pkg
                });

                const { paymentId, amount, currency } = createResp.data;

                // Отправим invoice через native кнопки Telegram Stars
                const title = 'MeeMee пакеты генераций';
                const description = `Оплата пакета ${pkg} через Telegram Stars`;
                const payload = JSON.stringify({ type: 'stars', paymentId });
                const providerToken = process.env.STARS_PROVIDER_TOKEN || '';

                // Telegraf invoice
                await ctx.replyWithInvoice({
                    title,
                    description,
                    payload,
                    provider_token: providerToken,
                    currency: 'XTR',
                    prices: [{ label: 'MeeMee', amount }],
                    need_name: false,
                    need_email: false
                } as any);
            } catch (e) {
                console.log('Failed to create Stars invoice', e);
                await ctx.reply('Не удалось создать счёт. Попробуйте позже.');
            }
        });

        // Pre-checkout и успешная оплата Stars
        this.bot.on('pre_checkout_query', async (ctx: any) => {
            try {
                await ctx.answerPreCheckoutQuery(true);
            } catch (e) {
                await ctx.answerPreCheckoutQuery(false, 'Ошибка pre-checkout');
            }
        });

        this.bot.on('successful_payment', async (ctx: any) => {
            try {
                const payload = ctx.message.successful_payment.invoice_payload;
                const data = JSON.parse(payload);
                if (data?.paymentId) {
                    const axios = (await import('axios')).default;
                    const paymentServiceUrl = process.env.PAYMENT_SERVICE_URL || 'http://payment-service:3003';
                    await axios.post(`${paymentServiceUrl}/payments/webhook/stars`, {
                        order_id: data.paymentId,
                        status: 'success',
                        telegram_payment_charge_id: ctx.message.successful_payment.telegram_payment_charge_id
                    });
                    await ctx.reply('Оплата получена! Генерации будут скоро начислены.');
                }
            } catch (e) {
                console.log('Failed to confirm Stars payment', e);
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