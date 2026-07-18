import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    outDir: fileURLToPath(new URL("../wordpress-plugin/htdc-form-wizard/dist", import.meta.url)),
    emptyOutDir: true,
    manifest: true,
    sourcemap: false,
  },
});

