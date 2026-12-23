import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    // Vercel's builder is several times slower than a laptop; 5 s blocked a release.
    testTimeout: 15000,
    environment: "jsdom",
    setupFiles: "./tests/setup.js",
    globals: true,
    css: true,
    // Exclude Playwright and nested worktrees from unit discovery
    exclude: [
      "node_modules/**",
      "tests/e2e/**",
      "docs/**", // Historical audit runners use Playwright, not Vitest
      "scripts/*.node-test.mjs", // Uses node:test; executed separately by the delivery gate
      "**/node_modules/**",
      ".claude/**", // claude-code worktrees shadow the main test tree
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      exclude: [
        "node_modules/",
        "tests/",
        "dist/",
        "**/*.config.js",
        "**/*.config.ts",
      ],
    },
  },
  resolve: {
    alias: {
      "@": "/src",
    },
  },
});
