import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * Runs the Vercel-style function in /api during `npm run dev`, so the same
 * server-side code (and the same server-only env vars) is used locally and in
 * production. Secrets are loaded from .env.local into process.env on the dev
 * server only; nothing without a VITE_ prefix ever reaches the browser bundle.
 */
function apiDev(): Plugin {
  return {
    name: "aura-api-dev",
    configureServer(server) {
      Object.assign(process.env, loadEnv(server.config.mode, process.cwd(), ""));
      server.middlewares.use("/api/investigate", async (req, res) => {
        try {
          const mod = await server.ssrLoadModule("/api/investigate.ts");
          await mod.default(req, res);
        } catch (err) {
          server.config.logger.error(String(err));
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader("Content-Type", "application/json");
          }
          res.end(JSON.stringify({ error: { code: "UPSTREAM_FAILED", message: "The local API handler crashed. See the terminal." } }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), apiDev()],
  build: {
    chunkSizeWarningLimit: 700,
  },
});
