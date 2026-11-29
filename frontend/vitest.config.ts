import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config";

// Reprend la configuration de Vite et ajoute celle des tests
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: "jsdom",
      setupFiles: "./src/test/setup.ts",
      css: false,
    },
  })
);