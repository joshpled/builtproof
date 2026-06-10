import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    // Pure-logic tests run in node; client-component tests opt in with
    // `// @vitest-environment jsdom` at the top of the file.
    environment: "node",
    include: [
      "lib/**/*.test.ts",
      "app/**/*.test.ts?(x)",
      "components/**/*.test.tsx",
    ],
    exclude: ["e2e/**", "node_modules/**"],
  },
});
