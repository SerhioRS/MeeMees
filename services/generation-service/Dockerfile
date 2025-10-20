# Используем Node 18 Alpine
FROM node:18-alpine

# Рабочая директория
WORKDIR /app

# Копируем package.json и package-lock.json (если есть)
COPY package*.json ./

# Устанавливаем зависимости с флагом для нестрогих peer-зависимостей
RUN npm install --legacy-peer-deps

# Копируем исходники
COPY src/ ./src/
COPY tsconfig.json ./

# Сборка TypeScript
RUN npm run build

# Открываем порт
EXPOSE 3004

# Команда запуска приложения
CMD ["node", "dist/main.js"]