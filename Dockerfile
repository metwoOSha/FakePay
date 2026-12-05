# Build: install the workspaces, compile the API and build the web app
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/prisma.config.ts ./apps/api/
COPY apps/api/prisma ./apps/api/prisma
COPY apps/web/package.json ./apps/web/
RUN npm ci
COPY apps/api ./apps/api
COPY apps/web ./apps/web
RUN npm run build -w @fakepay/api && npm run build -w @fakepay/web && npm prune --omit=dev && mkdir -p apps/api/node_modules

# Run: only what the server needs
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/api/package.json /app/apps/api/prisma.config.ts ./apps/api/
COPY --from=build /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=build /app/apps/api/prisma ./apps/api/prisma
COPY --from=build /app/apps/api/dist ./apps/api/dist
# The API serves the pages too (see web-app.config.ts)
COPY --from=build /app/apps/web/dist ./apps/web/dist
WORKDIR /app/apps/api
USER node
EXPOSE 4000
# Apply new migrations, then start. Safe to run on every start: applied ones are skipped.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
