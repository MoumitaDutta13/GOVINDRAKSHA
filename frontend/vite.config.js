
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import fs from "node:fs";

const keyPath = "./cert/dev-key.pem";
const certPath = "./cert/dev-cert.pem";

const certificatesExist =
  fs.existsSync(keyPath) &&
  fs.existsSync(certPath);

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],

  server: {
    host: "0.0.0.0",

    // Use local HTTPS certificates only when they exist.
    // Vercel provides HTTPS automatically.
    ...(certificatesExist
      ? {
          https: {
            key: fs.readFileSync(keyPath),
            cert: fs.readFileSync(certPath),
          },
        }
      : {}),

    proxy: {
      "/api": {
        target: "http://127.0.0.1:5000",
        changeOrigin: true,
      },
    },
  },
});
