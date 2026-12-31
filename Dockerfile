# syntax=docker/dockerfile:1

# ==============================================================================
# Stage 1: Builder — install all dependencies and build frontend + server
# ==============================================================================
FROM node:22-slim AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# ==============================================================================
# Stage 2: Runner — lean production runtime for Cloud Run
# ==============================================================================
FROM node:22-slim AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080

# Install only runtime server dependencies (excludes firebase/vite/typescript/etc.)
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy only compiled outputs and required runtime config
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/dist-server ./dist-server
COPY --from=builder /app/firebase-applet-config.json ./firebase-applet-config.json

# Prepare writable directories for security logs and lead backup vault
RUN mkdir -p /app/security-logs /app/server/data \
    && chown -R node:node /app

USER node

EXPOSE 8080

CMD ["node", "dist-server/server.js"]
