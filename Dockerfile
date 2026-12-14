FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json ./
RUN npm install

COPY tsconfig.json vite.config.ts index.html server.ts ./
COPY src ./src
COPY public ./public

RUN npx esbuild server.ts --platform=node --format=esm --packages=external --bundle --outfile=dist/server.js

FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV API_ONLY=true
ENV PORT=3000

COPY package.json ./
RUN npm install --omit=dev

COPY --from=builder /app/dist/server.js ./dist/server.js

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT}/health || exit 1

CMD ["node", "dist/server.js"]
