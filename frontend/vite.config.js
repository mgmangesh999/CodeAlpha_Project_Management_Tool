import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load the single root-level .env (one folder above frontend/)
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const PORT = process.env.PORT || 5000;

export default defineConfig({
  plugins: [react()],
  // Expose vars to the browser via import.meta.env
  define: {
    "import.meta.env.VITE_API_URL": JSON.stringify(
      process.env.VITE_API_URL || `http://localhost:${PORT}/api`
    ),
    "import.meta.env.VITE_GEMINI_API_KEY": JSON.stringify(
      process.env.GEMINI_API_KEY || ""
    ),
  },
  server: {
    port: 3000,
    proxy: {
      "/api": {
        target: `http://localhost:${PORT}`,
        changeOrigin: true,
      },
    },
  },
});
