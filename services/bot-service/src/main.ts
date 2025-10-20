import { NestFactory } from '@nestjs/core';
import { BotModule } from './bot.module';
import { BotService } from './bot.service';

async function bootstrap() {
    const app = await NestFactory.create(BotModule);

    const botService = new BotService();

    await botService.start();

    await app.listen(process.env.PORT || 3000);

    console.log(`Bot service running on port ${process.env.PORT || 3000}`);
}

bootstrap();