import { defineConfig } from "tsdown";

export default defineConfig({
  // migrate runs as the Railway pre-deploy command
  entry: ["src/index.ts", "src/migrate.ts"],
  platform: "node",
  format: "esm",
  deps: {
    // Workspace packages export TypeScript source, which the Docker image
    // deletes, so bundle them along with their dependencies. The server's own
    // npm dependencies stay external
    alwaysBundle: [/^@putting-pals\//],
    // ...except these, which the workspace packages import but OpenTelemetry
    // has to see as real modules: the pg instrumentation patches pg when it is
    // loaded from node_modules, and @opentelemetry/api must be the copy the
    // SDK registered with. Each is also a dependency of this package
    neverBundle: ["pg", /^@opentelemetry\//],
    onlyBundle: false,
  },
});
