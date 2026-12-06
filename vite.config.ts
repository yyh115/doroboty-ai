import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

import { sharedDemo } from "./server/shared-demo";

export default defineConfig(({ command, isPreview }) => ({
  plugins: [react(), tailwindcss(), sharedDemo()],
  define: {
    __NETLIFY_DEMO__: JSON.stringify(
      command === "build" && process.env.DOROBOTY_NETLIFY_BUILD === "1",
    ),
    __SHARED_DEMO__: JSON.stringify(
      (command === "serve" && !isPreview && Boolean(process.env.DOROBOTY_DEMO_STATE)) ||
        (command === "build" && process.env.DOROBOTY_NETLIFY_BUILD === "1"),
    ),
  },
  server: {
    fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/*.doroboty-state.json*"] },
  },
  base: "./",
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
}));
