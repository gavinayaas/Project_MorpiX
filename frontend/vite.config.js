import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],

  server: {
    host: "0.0.0.0",
    port: 5173,
    strictPort: true,

    proxy: {
      "/api/crew": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
        ws: true,
        timeout: 120000,
        proxyTimeout: 120000,

        configure(proxy) {
          proxy.on("error", (error) => {
            console.error("[Crew WebSocket]", error.message);
          });

          proxy.on("open", () => {
            console.log("[Crew WebSocket] Connected");
          });

          proxy.on("close", () => {
            console.log("[Crew WebSocket] Disconnected");
          });
        }
      },

      "/api/ai": {
        target: "http://127.0.0.1:8001",
        changeOrigin: true
      },

      "/api": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
        ws: true
      }
    }
  }
});
