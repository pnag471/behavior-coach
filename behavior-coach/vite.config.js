import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      // Forward /api/* to Flask so you never hit CORS issues in dev
      "/api": "http://localhost:5000",
    },
  },
});
