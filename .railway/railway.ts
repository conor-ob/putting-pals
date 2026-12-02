import {
  type BuildConfig,
  type DeployConfig,
  defineRailway,
  github,
  group,
  postgres,
  project,
  type RailwayProvidedVariable,
  type ReferencableServiceNode,
  service,
  volume,
} from "railway/iac";

function railwayPrivateNetworkingUrl(
  target: ReferencableServiceNode<RailwayProvidedVariable>,
): string {
  return `http://${toReferenceSyntax(target, "RAILWAY_PRIVATE_DOMAIN")}:${toReferenceSyntax(target, "PORT")}`;
}

// The SDK only supports whole-value references, so use Railway's
// `${{service.VAR}}` syntax to compose them into a string.
function toReferenceSyntax<K extends string>(
  target: ReferencableServiceNode<K>,
  variable: NoInfer<K>,
): string {
  return `\${{${target.name}.${variable}}}`;
}

function dockerBuildConfig({
  dockerfilePath,
  watchPatterns,
}: {
  dockerfilePath: string;
  watchPatterns?: string[];
}): Partial<BuildConfig> {
  return {
    buildEnvironment: "V3",
    builder: "DOCKERFILE",
    dockerfilePath,
    watchPatterns,
  };
}

export default defineRailway((ctx) => {
  const isProd = ctx.isEnvironment("production");

  // Deploy a commit only once its GitHub checks (⚡️ CI, 🚂 Deploy) pass
  const puttingPals = github("conor-ob/putting-pals", {
    checkSuites: true,
  });

  const postgresVolume = volume("postgres-volume", {
    allowOnlineResize: true,
    region: "europe-west4-drams3a",
    sizeMB: 5_000,
  });

  const postgresDatabase = postgres("postgres", {
    region: "europe-west4-drams3a",
  });

  // Railway's edge traces requests to these services and gives their deploys
  // the OTEL_EXPORTER_OTLP_* variables the OpenTelemetry SDKs export to
  const tracing = { enabled: true };

  // The Node.js SDK also exports metrics and logs over OTLP by default, and
  // Railway's receiver only accepts traces
  const otelTracesOnly = {
    OTEL_METRICS_EXPORTER: "none",
    OTEL_LOGS_EXPORTER: "none",
  };

  const euWest4 = { "europe-west4-drams3a": { numReplicas: 1 } };
  const deployConfig: Partial<DeployConfig> = {
    multiRegionConfig: euWest4,
    // restartPolicyType: "ON_FAILURE",
    // restartPolicyMaxRetries: 5,
    // limitOverride: {
    //   containers: {
    //     cpu: 1,
    //     memoryBytes: 1_000_000_000,
    //   },
    // },
    // healthcheckPath: "/api/health",
    // healthcheckTimeout: 300,
    // sleepApplication: !isProd,
  };

  const server = service("server", {
    source: puttingPals,
    env: {
      PORT: "8080",
      DATABASE_URL: postgresDatabase.env.DATABASE_URL,
      ...otelTracesOnly,
    },
    tracing,
    build: dockerBuildConfig({
      dockerfilePath: "apps/server/Dockerfile",
    }),
    preDeploy: "node /app/apps/server/dist/migrate.mjs",
    deploy: {
      ...deployConfig,
      healthcheckPath: "/health",
    },
  });

  const expo = service("expo", {
    source: puttingPals,
    env: {
      PORT: "8080",
      SERVER_URL: railwayPrivateNetworkingUrl(server),
    },
    tracing,
    build: dockerBuildConfig({
      dockerfilePath: "apps/expo/Dockerfile",
    }),
    deploy: {
      ...deployConfig,
      healthcheckPath: "/",
    },
  });

  const web = service("web", {
    source: puttingPals,
    env: {
      PORT: "8080",
      SERVER_URL: railwayPrivateNetworkingUrl(server),
    },
    tracing,
    build: dockerBuildConfig({
      dockerfilePath: "apps/web/Dockerfile",
    }),
    deploy: {
      ...deployConfig,
      healthcheckPath: "/",
    },
  });

  const espnSchema = service("espn-schema", {
    source: puttingPals,
    env: {
      DATABASE_URL: postgresDatabase.env.DATABASE_URL,
      ...otelTracesOnly,
    },
    tracing,
    build: dockerBuildConfig({
      dockerfilePath: "jobs/espn-schema/Dockerfile",
    }),
    deploy: {
      cronSchedule: isProd ? "*/5 * * * *" : "0 0 * * *",
      restartPolicyType: "NEVER",
    },
  });
  const leaderboardSync = service("leaderboard-sync", {
    source: puttingPals,
    env: {
      DATABASE_URL: postgresDatabase.env.DATABASE_URL,
      ...otelTracesOnly,
    },
    tracing,
    build: dockerBuildConfig({
      dockerfilePath: "jobs/leaderboard-sync/Dockerfile",
    }),
    deploy: {
      cronSchedule: isProd ? "*/5 * * * *" : "0 0 * * *",
      restartPolicyType: "NEVER",
    },
  });

  const jobs = group("jobs", [espnSchema, leaderboardSync]);
  const database = group("database", [postgresDatabase, postgresVolume]);
  const backend = group("backend", [server]);
  const frontend = group("frontend", [expo, web]);

  return project("putting-pals", {
    resources: [frontend, backend, database, jobs],
  });
});
