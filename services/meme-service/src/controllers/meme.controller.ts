import { Controller, Get, Param, Query } from '@nestjs/common';
import { MemeService } from '../services/meme.service';

@Controller('memes')
export class MemeController {
    constructor(private readonly memeService: MemeService) {}

    @Get()
    async getMemes(
        @Query('page') page: number = 1,
        @Query('limit') limit: number = 10
    ) {
        return await this.memeService.getActiveMemes(page, limit);
    }

    @Get(':id')
    async getMeme(@Param('id') id: string) {
        return await this.memeService.getMemeById(id);
    }

    @Get('status/:status')
    async getMemesByStatus(@Param('status') status: string) {
        return await this.memeService.getMemesByStatus(status);
    }
}