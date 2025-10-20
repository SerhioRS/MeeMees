FROM node:18-alpine

WORKDIR /app

# Копируем package.json и tsconfig.json
COPY package*.json ./
COPY tsconfig.json ./

# Устанавливаем зависимости с учетом peer-зависимостей
RUN npm install --legacy-peer-deps

# Копируем исходники
COPY src/ ./src/

# Собираем TypeScript в JavaScript
RUN npm run build

EXPOSE 3005

CMD ["node", "dist/main.js"]
