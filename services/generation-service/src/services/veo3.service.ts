import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { HttpsProxyAgent } from 'https-proxy-agent';

// Интерфейс для ответа генерации
interface IVeo3GenerationResponse {
    videoUrl: string;
    generationId: string;
    status: string;
}

// Интерфейс для ошибок API
interface IVeo3Error {
    message: string;
    code: string;
    details?: any;
}

@Injectable()
export class Veo3Service {
    private readonly logger = new Logger(Veo3Service.name);
    private readonly email: string;
    private readonly password: string;
    private readonly proxyUrl: string;
    private accessToken: string;
    private tokenExpiresAt: Date; // Время истечения токена

    // Константы для retry логики
    private readonly MAX_RETRIES = 3;
    private readonly RETRY_DELAY = 2000; // 2 секунды

    constructor() {
        this.email = process.env.VEO3_EMAIL;
        this.password = process.env.VEO3_PASSWORD;
        this.proxyUrl = process.env.PROXY_URL;

        // Валидация credentials при старте
        this.validateCredentials();
    }

    // ВАЛИДАЦИЯ CREDENTIALS
    private validateCredentials(): void {
        if (!this.email || !this.password) {
            throw new Error('VEO3_EMAIL and VEO3_PASSWORD must be set in environment variables');
        }
        this.logger.log('Veo3 credentials validated');
    }

    // СОЗДАНИЕ ПРОКСИ АГЕНТА (улучшенная версия)
    private getProxyAgent() {
        if (!this.proxyUrl) return undefined;

        try {
            return new HttpsProxyAgent(this.proxyUrl);
        } catch (error) {
            this.logger.error('Failed to create proxy agent:', error);
            return undefined; // Продолжаем без прокси если ошибка
        }
    }

    // ПРОВЕРКА ВАЛИДНОСТИ ТОКЕНА
    private isTokenValid(): boolean {
        return this.accessToken && this.tokenExpiresAt && new Date() < this.tokenExpiresAt;
    }

    // АУТЕНТИФИКАЦИЯ (улучшенная версия)
    async authenticate(): Promise<void> {
        try {
            this.logger.log('Authenticating with Veo3...');

            const response = await axios.post('https://labs.google.com/flow/auth', {
                email: this.email,
                password: this.password
            }, {
                httpsAgent: this.getProxyAgent(),
                timeout: 30000,
                validateStatus: (status) => status < 500 // Принимаем только 4xx ошибки
            });

            if (response.data.accessToken) {
                this.accessToken = response.data.accessToken;
                // Устанавливаем время истечения токена (предполагаем 1 час)
                this.tokenExpiresAt = new Date(Date.now() + 60 * 60 * 1000);

                this.logger.log('✅ Veo3 authenticated successfully');
            } else {
                throw new Error('No access token in response');
            }

        } catch (error) {
            this.logger.error('❌ Veo3 authentication failed:', error.response?.data || error.message);

            // Детализированные ошибки
            if (error.response?.status === 401) {
                throw new Error('Invalid Veo3 credentials');
            } else if (error.response?.status === 429) {
                throw new Error('Veo3 rate limit exceeded');
            } else if (error.code === 'ECONNREFUSED') {
                throw new Error('Veo3 service unavailable');
            } else {
                throw new Error(`Veo3 authentication failed: ${error.message}`);
            }
        }
    }

    // ГЕНЕРАЦИЯ ВИДЕО (улучшенная версия с retry)
    async generateVideo(prompt: string, retryCount: number = 0): Promise<string> {
        // Проверяем валидность токена
        if (!this.isTokenValid()) {
            await this.authenticate();
        }

        try {
            this.logger.log(`🎬 Generating video (attempt ${retryCount + 1}/${this.MAX_RETRIES + 1})`);

            const response = await axios.post<IVeo3GenerationResponse>(
                'https://labs.google.com/flow/generate',
                {
                    prompt: prompt,
                    settings: {
                        duration: 10,
                        quality: 'standard',
                        aspect_ratio: '16:9' // Добавляем соотношение сторон
                    }
                },
                {
                    headers: {
                        'Authorization': `Bearer ${this.accessToken}`,
                        'Content-Type': 'application/json',
                        'User-Agent': 'MeeMee-Bot/1.0' // Добавляем User-Agent
                    },
                    httpsAgent: this.getProxyAgent(),
                    timeout: 180000, // 3 минуты для генерации
                    validateStatus: (status) => status < 500
                }
            );

            if (response.data.videoUrl) {
                this.logger.log('✅ Video generated successfully');
                return response.data.videoUrl;
            } else {
                throw new Error('No video URL in response');
            }

        } catch (error) {
            this.logger.error(`❌ Video generation failed (attempt ${retryCount + 1}):`, error.message);

            // ОБРАБОТКА РАЗЛИЧНЫХ ОШИБОК
            if (error.response?.status === 401 && retryCount < this.MAX_RETRIES) {
                // Токен устарел - переаутентифицируемся и пробуем снова
                this.logger.log('🔄 Token expired, reauthenticating...');
                await this.authenticate();
                await this.delay(this.RETRY_DELAY);
                return this.generateVideo(prompt, retryCount + 1);

            } else if (error.response?.status === 429 && retryCount < this.MAX_RETRIES) {
                // Превышены лимиты - ждем и пробуем снова
                this.logger.log('⏳ Rate limit exceeded, waiting...');
                await this.delay(5000); // Ждем 5 секунд
                return this.generateVideo(prompt, retryCount + 1);

            } else if (error.code === 'ECONNABORTED' && retryCount < this.MAX_RETRIES) {
                // Таймаут - пробуем снова
                this.logger.log('⏰ Request timeout, retrying...');
                await this.delay(this.RETRY_DELAY);
                return this.generateVideo(prompt, retryCount + 1);

            } else {
                // Критическая ошибка или превышено количество попыток
                throw this.formatError(error);
            }
        }
    }

    // ПОСТРОЕНИЕ ПРОМПТА (улучшенная версия)
    buildPrompt(basePrompt: string, name: string, gender: string): string {
        try {
            // Валидация входных данных
            if (!basePrompt || !name || !gender) {
                throw new Error('Base prompt, name and gender are required');
            }

            // Очистка имени от запрещенных символов
            const cleanName = this.sanitizeName(name);

            // Перевод пола на русский
            const genderText = gender === 'male' ? 'мальчик' : 'девочка';

            // Замена плейсхолдеров
            let finalPrompt = basePrompt
                .replace(/\${name}/g, cleanName)
                .replace(/\${gender}/g, genderText);

            // Добавляем инструкции для улучшения качества
            finalPrompt += ' High quality, viral, funny, trending on TikTok';

            this.logger.log(`📝 Built prompt for ${cleanName} (${genderText})`);
            return finalPrompt;

        } catch (error) {
            this.logger.error('Error building prompt:', error);
            throw error;
        }
    }

    // САНИТАЦИЯ ИМЕНИ
    private sanitizeName(name: string): string {
        return name
            .trim() // Убираем пробелы по краям
            .slice(0, 50) // Ограничиваем длину
            .replace(/[<>{}[\]]/g, '') // Убираем опасные символы
            .replace(/\s+/g, ' '); // Заменяем множественные пробелы на один
    }

    // ФОРМАТИРОВАНИЕ ОШИБОК
    private formatError(error: any): Error {
        if (error.response?.data?.error) {
            return new Error(`Veo3 API Error: ${error.response.data.error}`);
        } else if (error.response?.status) {
            return new Error(`HTTP ${error.response.status}: ${error.message}`);
        } else {
            return new Error(`Video generation failed: ${error.message}`);
        }
    }

    // ЗАДЕРЖКА ДЛЯ RETRY
    private delay(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // ПРОВЕРКА СОЕДИНЕНИЯ (для health checks)
    async healthCheck(): Promise<boolean> {
        try {
            await this.authenticate();
            return true;
        } catch (error) {
            this.logger.error('Health check failed:', error);
            return false;
        }
    }
}