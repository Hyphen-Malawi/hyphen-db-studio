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

# Set only for deployments living under ip/project-name instead of their own port/domain
# (e.g. --build-arg VITE_BASE_PATH=/hyphen-db-studio/); must match the runtime BASE_PATH.
ARG VITE_BASE_PATH=/
ENV VITE_BASE_PATH=$VITE_BASE_PATH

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
# Must match the VITE_BASE_PATH the web build was compiled with, minus the trailing slash.
ENV BASE_PATH=

EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- "http://127.0.0.1:$PORT$BASE_PATH/api/projects" >/dev/null || exit 1

CMD ["npx", "tsx", "apps/server/src/index.ts"]
