# --- Build stage -----------------------------------------------------------
FROM node:20-alpine AS build
WORKDIR /app

COPY package.json ./
COPY apps/web/package.json apps/web/package.json
COPY packages/schema-core/package.json packages/schema-core/package.json
COPY packages/dbml-parser/package.json packages/dbml-parser/package.json
COPY packages/dbml-generator/package.json packages/dbml-generator/package.json
COPY packages/sql-generator/package.json packages/sql-generator/package.json
COPY packages/diagram-engine/package.json packages/diagram-engine/package.json

RUN npm install

COPY . .

RUN npm run build -w apps/web

# --- Runtime stage -----------------------------------------------------------
FROM nginx:1.27-alpine AS runtime

COPY infrastructure/nginx/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost/ >/dev/null || exit 1

CMD ["nginx", "-g", "daemon off;"]
