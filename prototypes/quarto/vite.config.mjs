import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { localMusic } from "./scripts/localMusic.mjs";
import { allowPlayback, streamHeaders } from "./worker/index.js";

export default defineConfig({
  build: {
    outDir: "dist/client",
  },
  optimizeDeps: {
    include: ["react", "react-dom/client"],
  },
  server: {
    host: "0.0.0.0",
    // Keep Vite's default exclusions and block the source MP3s and build output.
    fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/privado/**", "**/dist/client/stream/**"] },
    allowedHosts: ["terminal.local"],
    warmup: {
      clientFiles: ["./src/main.jsx"],
    },
  },
  plugins: [
    react(),
    {
      name: "quarto-local-music",
      apply: "serve",
      configureServer({ config, middlewares }) {
        const env = loadEnv(config.mode, config.envDir, "QUARTO_");
        middlewares.use(localMusic(env));
      },
      configurePreviewServer({ middlewares }) {
        middlewares.use("/stream", (req, res, next) => {
          const headers = req.headers;
          if (!allowPlayback(req.method, headers["sec-fetch-site"], headers["sec-fetch-dest"],
            headers.referer, headers.host)) return res.writeHead(403).end();
          const path = req.url.split("?")[0];
          for (const [key, value] of Object.entries(streamHeaders(path))) res.setHeader(key, value);
          next();
        });
      },
    },
  ],
});
