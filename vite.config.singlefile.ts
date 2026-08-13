/**
 * Single-file build: inlines all JS/CSS into one self-contained HTML file
 * (dist-single/index.html) suitable for publishing as a standalone artifact.
 *
 *   npm run build:single
 */
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import path from "path";

export default defineConfig({
  plugins: [react(), viteSingleFile()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: "dist-single",
    chunkSizeWarningLimit: 6000,
  },
});
