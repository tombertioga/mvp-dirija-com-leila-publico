import { defineConfig } from "vitest/config";
import path from "path";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: "@", replacement: path.resolve(__dirname, "src") },
      {
        find: /^npm:@base44\/sdk@\d+\.\d+\.\d+$/,
        replacement: path.resolve(__dirname, "base44/shared/base44SdkMock.js"),
      },
    ],
  },
  test: {
    environment: "node",
    globals: true,
    exclude: ["**/node_modules/**", "**/dist/**", "**/e2e/**", "**/playwright.config.*"],
  },
});