import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    fileParallelism: false,
    hookTimeout: 180000,
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      reporter: ["text", "html", "json-summary"],
    },
  },
});
