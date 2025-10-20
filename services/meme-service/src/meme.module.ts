import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MemeController } from './controllers/meme.controller';
import { MemeService } from './services/meme.service';
import { Meme, MemeSchema } from './schemas/meme.schema';

@Module({
    imports: [
        MongooseModule.forRoot(process.env.MONGODB_URI || 'mongodb://admin:strong_password_123@mongodb:27017/meemee?authSource=admin'),
        MongooseModule.forFeature([{ name: Meme.name, schema: MemeSchema }])
    ],
    controllers: [MemeController],
    providers: [MemeService],
    exports: [MemeService]
})
export class MemeModule {}