FROM node:22-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

FROM base AS builder
WORKDIR /app
COPY . .
RUN pnpm install
RUN cd apps/worker-service && npx tsc

FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4000

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/worker-service/dist ./dist
COPY --from=builder /app/apps/worker-service/package.json ./package.json

EXPOSE 4000

CMD ["node", "dist/index.js"]
