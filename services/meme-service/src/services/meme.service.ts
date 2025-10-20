import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Meme } from '../schemas/meme.schema';
import { IMeme } from '../interfaces/meme.interface';

const memesData = require('../../config/memes.json');



@Injectable()
export class MemeService {
    constructor(
        @InjectModel(Meme.name) private memeModel: Model<Meme>,
    ) {}

    async initializeMemes(): Promise<void> {
        const count = await this.memeModel.countDocuments();
        if (count === 0) {
            await this.memeModel.insertMany(memesData.memes);
            console.log('Memes initialized from JSON');
        }
    }

    async getActiveMemes(page: number | string = 1, limit: number | string = 10): Promise<IMeme[]> {

        this.initializeMemes()

        const pageNum = typeof page === 'string' ? parseInt(page, 10) : page;
        const limitNum = typeof limit === 'string' ? parseInt(limit, 10) : limit;

        const skip = (pageNum - 1) * limitNum;
        const memes = await this.memeModel.find(
            { status: 'active' },
            { _id: 0, id: 1, name: 1, prompt: 1, coverImage: 1 }
        )
            .skip(skip)
            .limit(limitNum)
            .exec();

        return memes.map(meme => meme.toObject() as unknown as IMeme);
    }

    async getMemeById(memeId: string): Promise<IMeme | null> {
        const meme = await this.memeModel.findOne(
            { id: memeId, status: 'active' },
            { _id: 0, id: 1, name: 1, prompt: 1, coverImage: 1 }
        ).exec();

        return meme ? meme.toObject() as unknown as IMeme : null;
    }

    async incrementGenerationCount(memeId: string): Promise<void> {
        await this.memeModel.updateOne(
            { id: memeId },
            { $inc: { generationCount: 1 } }
        );
    }

    async getMemesByStatus(status: string): Promise<IMeme[]> {
        const memes = await this.memeModel.find(
            { status },
            { _id: 0, id: 1, name: 1, prompt: 1, coverImage: 1, status: 1 }
        ).exec();

        return memes.map(meme => meme.toObject() as unknown as IMeme);
    }
}