import { defineConfig } from "vite";
import path from "path";
import { htmlContent } from "./tools/html-plugin.js";

process.env.BROWSER = "chrome";

export default defineConfig({
  root: ".",

  server: {
    open: true,
    host: "127.0.0.1",
  },

  build: {
    outDir: "dist",
    emptyOutDir: true,
    assetsDir: "assets",
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, "index.html"),
        privacy: path.resolve(__dirname, "privacy.html"),
      },
    },
  },

  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "@js": path.resolve(__dirname, "src/scripts"),
      "@scss": path.resolve(__dirname, "src/styles"),
      "@assets": path.resolve(__dirname, "src/assets"),
    },
  },

  plugins: [htmlContent()],
});
