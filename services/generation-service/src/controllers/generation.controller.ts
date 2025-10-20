import { Controller, Post, Get, Body, Param, ParseIntPipe } from '@nestjs/common';
import { GenerationService } from '../services/generation.service';
import { ICreateGeneration } from '../interfaces/createGeneration.interface';

@Controller('generations')
export class GenerationController {
    constructor(private readonly generationService: GenerationService) {}

    @Post()
    async createGeneration(@Body() generationData: ICreateGeneration) {
        try {
            const generation = await this.generationService.createGeneration(generationData);
            return {
                success: true,
                id: generation.id,
                status: generation.status
            };
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

    @Get(':id')
    async getGeneration(@Param('id') id: string) {
        const generation = await this.generationService.getGenerationById(id);
        if (!generation) {
            return {
                success: false,
                error: 'Generation not found'
            };
        }
        return {
            success: true,
            generation: generation
        };
    }

    @Get('user/:userId')
    async getUserGenerations(@Param('userId', ParseIntPipe) userId: number) {
        const generations = await this.generationService.getUserGenerations(userId);
        return {
            success: true,
            generations: generations
        };
    }
}