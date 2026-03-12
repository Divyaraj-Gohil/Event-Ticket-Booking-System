FROM node:20-alpine AS build

WORKDIR /app

COPY package.json package-lock.json* vite.config.js index.html ./
COPY src ./src

RUN npm install
RUN npm run build

FROM node:20-alpine

WORKDIR /app

ENV NODE_ENV=production

RUN npm install -g serve

COPY --from=build /app/dist ./dist

EXPOSE 4173

CMD ["serve", "-s", "dist", "-l", "4173"]

