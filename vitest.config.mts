import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: {
    environment: "node",
    // An in-memory Postgres per test file, never .data/ or your DATABASE_URL. CI sets
    // TEST_DATABASE_URL to a real Postgres so row locking is tested under real concurrency.
    env: {
      PGLITE_DIR: "memory://",
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "",
      MPESA_ENV: "mock",
      RESEND_API_KEY: "",
    },
    testTimeout: 30_000,
  },
});
