import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Generation } from '../schemas/generation.schema';
import { IGeneration } from '../interfaces/generation.interface';
import { ICreateGeneration } from '../interfaces/createGeneration.interface';

@Injectable()
export class GenerationService {
    constructor(
        @InjectModel(Generation.name) private generationModel: Model<Generation>,
    ) {}

    async createGeneration(generationData: ICreateGeneration): Promise<IGeneration> {
        const newGeneration = new this.generationModel(generationData);

        const savedGeneration = await newGeneration.save();

        // @ts-ignore
        const result = savedGeneration.toObject() as unknown as IGeneration;

        console.log('Generation task created:', result.id);
        return result;
    }

    async getGenerationById(id: string): Promise<IGeneration | null> {
        const generation = await this.generationModel.findById(id).exec();

        if (!generation) {
            console.log('Generation not found:', id);
            return null;
        }

        // @ts-ignore
        return generation.toObject() as unknown as IGeneration;
    }

    async getUserGenerations(userId: number, limit: number = 10): Promise<IGeneration[]> {
        const generations = await this.generationModel
            .find({ userId })
            .sort({ createdAt: -1 })
            .limit(limit)
            .exec();

        // @ts-ignore
        return generations.map(gen => gen.toObject() as unknown as IGeneration);
    }

    async updateGenerationStatus(
        id: string,
        status: 'queued' | 'processing' | 'done' | 'failed',
        videoUrl?: string,
        errorMessage?: string
    ): Promise<IGeneration | null> {

        const updateData: any = { status };

        if (videoUrl)
            updateData.videoUrl = videoUrl;

        if (errorMessage)
            updateData.errorMessage = errorMessage;

        const updatedGeneration = await this.generationModel
            .findByIdAndUpdate(
                id,
                updateData,
                { new: true }
            )
            .exec();

        if (!updatedGeneration) {
            console.log('Generation not found for update:', id);
            return null;
        }

        console.log('Generation status updated:', id, status);
        // @ts-ignore
        return updatedGeneration.toObject() as unknown as IGeneration;
    }

    async getQueuedGenerations(): Promise<IGeneration[]> {
        const queuedGenerations = await this.generationModel
            .find({ status: 'queued' })
            .sort({ createdAt: 1 })
            .limit(10)
            .exec();

        // @ts-ignore
        return queuedGenerations.map(gen => gen.toObject() as unknown as IGeneration);
    }

    async getProcessingGenerations(): Promise<IGeneration[]> {
        const processingGenerations = await this.generationModel
            .find({ status: 'processing' })
            .exec();

        // @ts-ignore
        return processingGenerations.map(gen => gen.toObject() as unknown as IGeneration);
    }
}