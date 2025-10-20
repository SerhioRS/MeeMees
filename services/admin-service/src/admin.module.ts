import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminController } from './controllers/admin.controller';
import { AdminService } from './services/admin.service';
import { Admin, AdminSchema } from './schemas/admin.schema';

@Module({
    imports: [
        MongooseModule.forRoot(process.env.MONGODB_URI || 'mongodb://admin:strong_password_123@mongodb:27017/meemee?authSource=admin'),
        MongooseModule.forFeature([{ name: Admin.name, schema: AdminSchema }])
    ],
    controllers: [AdminController],
    providers: [AdminService],
    exports: [AdminService]
})
export class AdminModule {}