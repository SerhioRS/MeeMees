FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
COPY tsconfig.json ./

RUN npm install --legacy-peer-deps


COPY src/ ./src/

RUN npm run build

EXPOSE 3002

CMD ["node", "dist/main.js"]