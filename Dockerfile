FROM node:22-bookworm-slim AS frontend

WORKDIR /build
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.14-slim

WORKDIR /app

RUN apt-get update && apt-get install -y \
    nginx supervisor libgl1 libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

COPY backend/requirements.txt /tmp/requirements.txt
COPY backend/ai_service/requirements.txt /tmp/ai-requirements.txt

RUN pip install --no-cache-dir \
    -r /tmp/requirements.txt \
    -r /tmp/ai-requirements.txt

COPY backend/ /app/backend/
COPY --from=frontend /build/dist /var/www/morphix
COPY deploy/nginx.conf /etc/nginx/nginx.conf
COPY deploy/supervisord.conf /etc/supervisord.conf

EXPOSE 10000

CMD ["supervisord", "-n", "-c", "/etc/supervisord.conf"]
