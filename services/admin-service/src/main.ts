import { NestFactory } from '@nestjs/core';
import { AdminModule } from './admin.module';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
    const app = await NestFactory.create(AdminModule);
    
    app.useGlobalPipes(new ValidationPipe());
    app.enableCors();
    
    await app.listen(process.env.PORT || 3005);
    console.log(`Admin service running on port ${process.env.PORT || 3005}`);
}
bootstrap();