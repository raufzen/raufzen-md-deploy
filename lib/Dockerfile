FROM node:22-bookworm-slim

WORKDIR /app

ENV NODE_ENV=production
ENV PUPPETEER_SKIP_DOWNLOAD=true

COPY package.json package-lock.json ./

RUN npm install --no-audit --no-fund

COPY . .

EXPOSE 5000

CMD ["npm", "run", "start:optimized"]
