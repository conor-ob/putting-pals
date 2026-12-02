import type { IncomingMessage, Server, ServerResponse } from "node:http";
import type { FastifyInstance, FastifyServerOptions } from "fastify";
import Fastify from "fastify";

import registerCorsPlugin from "~/plugins/cors";
import registerLoggerPlugin from "~/plugins/logger";
import registerModulePlugin from "~/plugins/module";
import registerOtelPlugin from "~/plugins/otel";
import registerRateLimitPlugin from "~/plugins/ratelimit";
import registerTrpcPlugin from "~/plugins/trpc";
import registerHealthCheckRoute from "~/routes/health";

export function createServer(opts?: FastifyServerOptions) {
  const fastify: FastifyInstance<Server, IncomingMessage, ServerResponse> =
    Fastify(opts);

  // first, so every route registered after it is traced
  registerOtelPlugin(fastify);
  registerLoggerPlugin(fastify);
  registerCorsPlugin(fastify);
  registerRateLimitPlugin(fastify);
  registerModulePlugin(fastify);
  registerTrpcPlugin(fastify);
  registerHealthCheckRoute(fastify);

  return fastify;
}
