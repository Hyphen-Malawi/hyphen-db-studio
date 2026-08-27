# --- Build stage -----------------------------------------------------------
FROM node:24-alpine AS build
WORKDIR /app

COPY package.json ./
COPY apps/web/package.json apps/web/package.json
COPY apps/server/package.json apps/server/package.json
COPY packages/schema-core/package.json packages/schema-core/package.json
COPY packages/dbml-parser/package.json packages/dbml-parser/package.json
COPY packages/dbml-generator/package.json packages/dbml-generator/package.json
COPY packages/sql-generator/package.json packages/sql-generator/package.json
COPY packages/diagram-engine/package.json packages/diagram-engine/package.json

RUN npm install

COPY . .

RUN npm run build

# --- Runtime stage -----------------------------------------------------------
FROM node:24-alpine AS runtime
WORKDIR /app

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/packages ./packages
COPY --from=build /app/apps/server ./apps/server
COPY --from=build /app/apps/web/dist ./apps/web/dist

ENV NODE_ENV=production
ENV PORT=3000
ENV WEB_DIST=/app/apps/web/dist
ENV DATABASE_PATH=/app/data/hyphen-db-studio.sqlite

EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost:3000/api/projects >/dev/null || exit 1

CMD ["npx", "tsx", "apps/server/src/index.ts"]
