# MeeMee - Telegram Bot для генерации мем-видео

## Описание проекта

MeeMee - это Telegram бот для создания персонализированных мем-видео с помощью ИИ. Пользователи могут выбирать из различных шаблонов мемов, вводить имя персонажа и получать готовое видео.

## Архитектура

Проект построен на микросервисной архитектуре с использованием:
- **NestJS** - основной фреймворк
- **MongoDB** - база данных
- **Redis** - кэширование и очереди
- **RabbitMQ** - очереди сообщений
- **Docker** - контейнеризация
- **Veo3** - генерация видео

## Сервисы

1. **bot-service** (порт 3000) - Telegram бот
2. **user-service** (порт 3001) - управление пользователями
3. **meme-service** (порт 3002) - каталог мемов
4. **payment-service** (порт 3003) - платежная система
5. **generation-service** (порт 3004) - генерация видео
6. **admin-service** (порт 3005) - админ-панель
7. **admin-frontend** (порт 8080) - веб-интерфейс админки

## Установка и запуск

### Предварительные требования

- Docker и Docker Compose
- Node.js 18+
- MongoDB
- Redis
- RabbitMQ

### Переменные окружения

Создайте файл `.env` на основе `.env.example`:

```bash
# MongoDB
MONGO_USER=admin
MONGO_PASSWORD=password123

# Redis
REDIS_PASSWORD=redis_password

# RabbitMQ
RABBITMQ_USER=admin
RABBITMQ_PASSWORD=password123

# JWT
JWT_SECRET=your_jwt_secret_key

# Bot
BOT_TOKEN=your_telegram_bot_token
BOT_USERNAME=meemee_bot
WEBHOOK_DOMAIN=https://yourdomain.com

# Payment Services
LAVATOP_API_KEY=your_lavatop_api_key
ZEROX_PROCESSING_API_KEY=your_zerox_processing_api_key

# Veo3
VEO3_EMAIL=huuhaibui944@gmail.com
VEO3_PASSWORD=2Mz5X7cJpc9
PROXY_URL=http://tesla1378:hnQxCwK8gj@96.62.97.39:50100

# Admin
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123

# Quotas
FREE_QUOTA=1
```

### Запуск

```bash
# Клонируйте репозиторий
git clone <repository-url>
cd MeeMee

# Создайте .env файл
cp env.example .env

# Запустите все сервисы
docker-compose up -d

# Проверьте статус
docker-compose ps
```

## Функциональность

### Пользовательские функции

1. **Регистрация и авторизация** - автоматическая при первом использовании бота
2. **Каталог мемов** - просмотр доступных шаблонов с пагинацией
3. **Генерация видео** - создание персонализированных мем-видео
4. **Баланс** - отслеживание бесплатных и платных генераций
5. **Платежи** - покупка дополнительных генераций (карта, крипто, Telegram Stars)
6. **Реферальная система** - приглашение друзей за бонусы
7. **Поддержка** - FAQ и обратная связь

### Админские функции

1. **Статистика** - пользователи, платежи, генерации, доходы
2. **Управление пользователями** - поиск, просмотр деталей
3. **Отчеты** - экспорт данных в CSV/JSON
4. **Уведомления** - массовые рассылки
5. **Мониторинг** - статус очередей и сервисов

## API Endpoints

### Bot Service
- `POST /webhook/{token}` - webhook для Telegram

### User Service
- `POST /users` - создание пользователя
- `GET /users/{telegramId}` - получение пользователя
- `GET /users/{telegramId}/balance` - баланс пользователя
- `POST /users/{telegramId}/referral` - добавление реферала
- `GET /users/search` - поиск пользователей
- `GET /users/stats` - статистика пользователей

### Payment Service
- `POST /payments` - создание платежа
- `GET /payments/{id}` - получение платежа
- `POST /payments/webhook/lavatop` - webhook LavaTop
- `POST /payments/webhook/0xprocessing` - webhook 0xprocessing
- `GET /payments/stats/{period}` - статистика платежей

### Generation Service
- `POST /generations` - создание генерации
- `GET /generations/{id}` - получение генерации
- `GET /generations/user/{userId}` - генерации пользователя
- `GET /generations/stats` - статистика генераций

### Admin Service
- `POST /admin/login` - авторизация админа
- `GET /admin/stats` - общая статистика
- `GET /admin/users/search` - поиск пользователей
- `POST /admin/notify` - отправка уведомлений
- `GET /admin/export/{type}` - экспорт данных

## Мониторинг и логи

Логи всех сервисов доступны через Docker:

```bash
# Просмотр логов всех сервисов
docker-compose logs -f

# Логи конкретного сервиса
docker-compose logs -f bot-service
docker-compose logs -f generation-service
```

## Разработка

### Структура проекта

```
services/
├── bot-service/          # Telegram бот
├── user-service/         # Управление пользователями
├── meme-service/         # Каталог мемов
├── payment-service/      # Платежная система
├── generation-service/   # Генерация видео
├── admin-service/        # Админ API
└── admin-frontend/       # Веб-интерфейс админки
```

### Добавление нового мема

1. Добавьте мем в `config/memes.json`:
```json
{
  "id": "new-meme",
  "name": "Новый мем",
  "prompt": "Создай мем с персонажем ${name} (${gender})",
  "coverImage": "https://example.com/cover.jpg",
  "status": "active"
}
```

2. Перезапустите meme-service:
```bash
docker-compose restart meme-service
```

### Локальная разработка

```bash
# Установка зависимостей
cd services/bot-service
npm install

# Запуск в режиме разработки
npm run dev

# Аналогично для других сервисов
```

## Безопасность

- Все пароли и токены хранятся в переменных окружения
- JWT токены для авторизации админов
- Валидация входных данных
- Обработка ошибок и логирование

## Производительность

- Очереди для асинхронной обработки генераций
- Redis для кэширования
- Пагинация для больших списков
- Retry логика для внешних API

## Troubleshooting

### Частые проблемы

1. **Бот не отвечает**
   - Проверьте BOT_TOKEN
   - Убедитесь что webhook настроен правильно

2. **Генерация не работает**
   - Проверьте доступы к Veo3
   - Убедитесь что прокси работает
   - Проверьте логи generation-service

3. **Платежи не проходят**
   - Проверьте API ключи платежных систем
   - Убедитесь что webhooks настроены

### Полезные команды

```bash
# Перезапуск сервиса
docker-compose restart service-name

# Просмотр статуса
docker-compose ps

# Очистка логов
docker-compose logs --tail=100 service-name

# Подключение к базе данных
docker-compose exec mongodb mongo
```

## Лицензия

MIT License
