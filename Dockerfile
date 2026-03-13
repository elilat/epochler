# Stage 1: Build frontend
FROM node:22-alpine AS frontend-build
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Runtime
FROM python:3.12-slim AS runtime
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends git && \
    rm -rf /var/lib/apt/lists/*

COPY backend/ ./backend/
WORKDIR /app/backend
RUN pip install --no-cache-dir .

COPY --from=frontend-build /app/frontend/dist /app/backend/epochler/static

WORKDIR /app
EXPOSE 8000

CMD ["epochler"]
