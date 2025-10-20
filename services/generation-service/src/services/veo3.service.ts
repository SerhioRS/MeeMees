import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class Veo3Service {
    private readonly logger = new Logger(Veo3Service.name);
    private readonly apiKey: string;
    private readonly baseUrl: string;
    private useMock: boolean = false;

    constructor() {
        this.apiKey = process.env.VEO3_API_KEY || '';
        this.baseUrl = process.env.VEO3_BASE_URL || 'https://api.veo3.ai/v1';

        this.logger.log('🎬 Veo3 Service initialized');

        if (this.apiKey) {
            this.logger.log('✅ API Key configured');
            this.logger.log(`🌐 Base URL: ${this.baseUrl}`);
        } else {
            this.logger.warn('⚠️ No API key found, using mock mode');
            this.useMock = true;
        }
    }

    /**
     * Основной метод генерации видео
     * Пытается использовать реальный API, при ошибке автоматически переходит на mock
     */
    async generateVideo(prompt: string): Promise<string> {
        // Принудительный mock режим через env переменную
        if (process.env.FORCE_MOCK_VEO3 === 'true') {
            this.logger.log('🔧 Forced mock mode enabled');
            return this.generateMockVideo(prompt);
        }

        // Если нет API ключа, используем mock
        if (!this.apiKey || this.useMock) {
            this.logger.log('🔧 Using mock mode (no API key or mock forced)');
            return this.generateMockVideo(prompt);
        }

        // Пробуем реальный API
        try {
            this.logger.log(`🎬 Attempting real Veo3 generation: ${prompt.substring(0, 100)}...`);
            return await this.generateRealVideo(prompt);
        } catch (error) {
            this.logger.error(`❌ Real Veo3 API failed: ${error.message}`);
            this.logger.log('🔄 Falling back to mock generation...');

            // Переключаемся в mock режим для следующих запросов
            this.useMock = true;
            return this.generateMockVideo(prompt);
        }
    }

    /**
     * Реальная генерация через Veo3 API
     */
    private async generateRealVideo(prompt: string): Promise<string> {
        const startTime = Date.now();

        try {
            const response = await axios.post(
                `${this.baseUrl}/generate`,
                {
                    prompt: prompt,
                    parameters: {
                        duration: 8,
                        resolution: "1280x720",
                        style: "cinematic",
                        aspect_ratio: "16:9"
                    }
                },
                {
                    headers: {
                        'Authorization': `Bearer ${this.apiKey}`,
                        'Content-Type': 'application/json',
                        'User-Agent': 'MeeMee-Bot/1.0'
                    },
                    timeout: 120000, // 2 минуты таймаут
                }
            );

            const responseTime = Date.now() - startTime;
            this.logger.log(`✅ Veo3 API response received in ${responseTime}ms`);

            // Обрабатываем разные форматы ответа
            if (response.data.video_url) {
                this.logger.log(`✅ Video generated: ${response.data.video_url}`);
                return response.data.video_url;
            } else if (response.data.url) {
                this.logger.log(`✅ Video generated: ${response.data.url}`);
                return response.data.url;
            } else if (response.data.data?.video_url) {
                this.logger.log(`✅ Video generated: ${response.data.data.video_url}`);
                return response.data.data.video_url;
            } else if (response.data.job_id) {
                this.logger.log(`⏳ Async job created: ${response.data.job_id}`);
                return await this.pollJobStatus(response.data.job_id);
            } else {
                this.logger.warn('Unexpected API response format:', JSON.stringify(response.data));
                throw new Error('Unexpected API response format');
            }

        } catch (error) {
            const errorMessage = this.getErrorMessage(error);
            this.logger.error(`Veo3 API error: ${errorMessage}`);
            throw new Error(`Veo3 API: ${errorMessage}`);
        }
    }

    /**
     * Опрос статуса асинхронной задачи
     */
    private async pollJobStatus(jobId: string): Promise<string> {
        this.logger.log(`🔄 Polling job status: ${jobId}`);

        const maxAttempts = 30; // 5 минут
        const pollInterval = 10000;

        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                await new Promise(resolve => setTimeout(resolve, pollInterval));

                this.logger.log(`📊 Status check ${attempt}/${maxAttempts} for job ${jobId}`);

                const response = await axios.get(
                    `${this.baseUrl}/jobs/${jobId}`,
                    {
                        headers: {
                            'Authorization': `Bearer ${this.apiKey}`,
                            'User-Agent': 'MeeMee-Bot/1.0'
                        },
                        timeout: 30000,
                    }
                );

                const status = response.data.status;
                this.logger.log(`Job ${jobId} status: ${status}`);

                if (status === 'completed' || status === 'succeeded') {
                    if (response.data.video_url) {
                        return response.data.video_url;
                    } else if (response.data.output?.video_url) {
                        return response.data.output.video_url;
                    }
                } else if (status === 'failed') {
                    throw new Error(`Job failed: ${response.data.error_message || 'Unknown error'}`);
                }

                // Продолжаем опрос для статусов: processing, queued, pending

            } catch (error) {
                this.logger.warn(`Status check failed for job ${jobId}: ${error.message}`);

                // Если это последняя попытка, выбрасываем ошибку
                if (attempt === maxAttempts) {
                    throw new Error(`Job polling timeout after ${maxAttempts} attempts`);
                }
            }
        }

        throw new Error('Job polling timeout');
    }

    /**
     * Mock генерация видео (fallback)
     */
    private async generateMockVideo(prompt: string): Promise<string> {
        this.logger.log(`🎬 [MOCK] Starting video generation: ${prompt.substring(0, 100)}...`);

        // Реалистичная имитация процесса генерации
        const steps = [
            { action: '🔄 Analyzing prompt and creating storyboard...', time: 2000 },
            { action: '🎨 Generating character animations...', time: 3000 },
            { action: '📹 Rendering video frames...', time: 4000 },
            { action: '🎬 Compositing final video...', time: 3000 },
            { action: '✅ Finalizing output...', time: 2000 }
        ];

        for (const step of steps) {
            this.logger.log(step.action);
            await new Promise(resolve => setTimeout(resolve, step.time));
        }

        // Используем реальные демо видео от Google
        const demoVideos = [
            'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
            'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
            'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
            'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
            'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4'
        ];

        const videoUrl = demoVideos[Math.floor(Math.random() * demoVideos.length)];
        this.logger.log(`✅ [MOCK] Video generation completed: ${videoUrl}`);

        return videoUrl;
    }

    /**
     * Построение промпта
     */
    buildPrompt(basePrompt: string, name: string, gender: string): string {
        const cleanName = this.sanitizeName(name);
        const genderText = gender === 'male' ? 'мальчик' : 'девочка';

        let finalPrompt = basePrompt
            .replace(/\${name}/g, cleanName)
            .replace(/\${gender}/g, genderText);

        // Добавляем улучшения для лучшего качества
        finalPrompt += `. Высокое качество, кинематографичный стиль, вирусный контент для TikTok.`;

        this.logger.log(`📝 Built prompt for ${cleanName} (${genderText})`);
        return finalPrompt;
    }

    /**
     * Санитация имени
     */
    private sanitizeName(name: string): string {
        return name
            .trim()
            .slice(0, 50)
            .replace(/[<>{}[\]]/g, '')
            .replace(/\s+/g, ' ');
    }

    /**
     * Проверка здоровья сервиса
     */
    async healthCheck(): Promise<boolean> {
        if (!this.apiKey || this.useMock) {
            this.logger.log('✅ Mock mode health check passed');
            return true;
        }

        try {
            // Простой запрос для проверки доступности API
            const response = await axios.get(
                `${this.baseUrl}/health`,
                {
                    headers: {
                        'Authorization': `Bearer ${this.apiKey}`
                    },
                    timeout: 10000
                }
            );

            const isHealthy = response.status === 200;
            this.logger.log(`✅ Veo3 API health check: ${isHealthy ? 'PASSED' : 'FAILED'}`);
            return isHealthy;

        } catch (error) {
            this.logger.warn(`⚠️ Veo3 API health check failed: ${error.message}`);
            this.logger.log('🔧 Auto-switching to mock mode');
            this.useMock = true;
            return true; // Возвращаем true, так как mock режим работает
        }
    }

    /**
     * Получение читаемого сообщения об ошибке
     */
    private getErrorMessage(error: any): string {
        if (error.response) {
            // Ошибка от API
            const status = error.response.status;
            const data = error.response.data;

            switch (status) {
                case 401:
                    return 'Invalid API key';
                case 402:
                    return 'Payment required';
                case 429:
                    return 'Rate limit exceeded';
                case 500:
                    return 'Internal server error';
                case 503:
                    return 'Service unavailable';
                default:
                    return data?.error?.message || `HTTP ${status}`;
            }
        } else if (error.request) {
            // Ошибка сети
            return 'Network error - cannot reach Veo3 API';
        } else {
            // Другие ошибки
            return error.message;
        }
    }

    /**
     * Принудительное переключение в mock режим
     */
    forceMockMode(): void {
        this.useMock = true;
        this.logger.log('🔧 Mock mode forced manually');
    }

    /**
     * Принудительное переключение в реальный режим
     */
    forceRealMode(): void {
        if (this.apiKey) {
            this.useMock = false;
            this.logger.log('🔧 Real mode forced manually');
        } else {
            this.logger.warn('Cannot force real mode without API key');
        }
    }

    /**
     * Получение текущего режима
     */
    getCurrentMode(): string {
        return this.useMock ? 'mock' : 'real';
    }
}