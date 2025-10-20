FROM node:20-alpine

WORKDIR /app

# Копируем файлы
COPY package*.json ./
RUN npm install --legacy-peer-deps --force
COPY . .

# Открываем порт 80
EXPOSE 80

# Запускаем простой HTTP сервер для статики
RUN npm install -g http-server
CMD ["http-server", "-p", "80", "-a", "0.0.0.0"]
