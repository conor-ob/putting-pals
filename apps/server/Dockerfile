# https://fintlabs.medium.com/optimized-multi-stage-docker-builds-with-turborepo-and-pnpm-for-nodejs-microservices-in-a-monorepo-c686fdcf051f

# Base Alpine image
FROM node:26.13.1-alpine@sha256:6bd9ab43c0ec0190ca7b2d193906cb8b7edf6e7f4afa43ddeccd6452710bffb5 AS alpine
RUN apk add --no-cache libc6-compat

# Setup pnpm and turbo
FROM alpine AS base
RUN npm install -g pnpm turbo \
    && pnpm config set store-dir /root/.local/share/pnpm/store/v3

# Prune projects to isolate subworkspace
FROM base AS pruner
WORKDIR /app
COPY . .
RUN turbo prune --scope=@putting-pals/server --docker

# Build stage
FROM base AS builder
ARG PORT
ARG DATABASE_URL

WORKDIR /app

# Copy only lockfiles and pruned workspace manifests first
COPY --from=pruner /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
COPY --from=pruner /app/out/pnpm-workspace.yaml ./pnpm-workspace.yaml
COPY --from=pruner /app/out/json/ .

# Install dependencies (layer cached by Docker if lockfile unchanged)
RUN pnpm install --frozen-lockfile

# Copy full source for the isolated workspace
COPY --from=pruner /app/out/full/ .

# Turbo codegen and build
RUN turbo build --filter=@putting-pals/server

# Prune production dependencies
RUN pnpm prune --prod --no-optional
RUN rm -rf ./**/*/src

# Runner stage
FROM alpine AS runner
RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nodejs
USER nodejs

WORKDIR /app
COPY --from=builder --chown=nodejs:nodejs /app .

WORKDIR /app/apps/server

ARG PORT
ARG DATABASE_URL

ENV NODE_ENV=production
ENV PORT=${PORT}
ENV DATABASE_URL=${DATABASE_URL}

EXPOSE ${PORT}

# OpenTelemetry: the --import registers the SDK before the app's modules load,
# and the loader hook lets it patch the packages they import as ES modules
# (pg, fastify). The SDK reads its endpoint, headers and service name from the
# OTEL_* variables Railway sets when tracing is on for the service (run the
# image elsewhere with OTEL_SDK_DISABLED=true). Only the instrumentations for
# what this service uses are enabled
ENV OTEL_NODE_ENABLED_INSTRUMENTATIONS=http,undici,pg,pino
# Skip the cloud metadata probes (GCP, AWS, Azure) the default detectors make
ENV OTEL_NODE_RESOURCE_DETECTORS=env,host,os,process,serviceinstance

CMD ["node", "--experimental-loader=@opentelemetry/instrumentation/hook.mjs", "--import", "@opentelemetry/auto-instrumentations-node/register", "dist/index.mjs"]
