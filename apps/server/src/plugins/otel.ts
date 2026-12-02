import { FastifyOtelInstrumentation } from "@fastify/otel";
import type { FastifyInstance } from "fastify";

// The http instrumentation (loaded by the --import in the Dockerfile) opens one
// SERVER span per request. This plugin names it after the matched route and
// adds spans for the route's hooks and handler under it. It uses the tracer
// provider the SDK registered globally; without one it records nothing
const fastifyOtel = new FastifyOtelInstrumentation({
  // Railway's healthcheck polls /health, which would drown out real requests
  ignorePaths: "/health",
});

export default function (fastify: FastifyInstance) {
  fastify.register(fastifyOtel.plugin());
}
