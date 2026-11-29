FROM node:22-alpine

WORKDIR /app

# On installe d'abord les dépendances (meilleur usage du cache Docker)
COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src

ENV NODE_ENV=production
EXPOSE 5000

CMD ["node", "src/server.js"]