import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import process from "node:process";

export default defineConfig({
  plugins: [react()],
  define: {
    "import.meta.env.AMPLIFY_BACKEND_URL": JSON.stringify(
      process.env.AMPLIFY_BACKEND_URL ?? "",
    ),
    "import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY": JSON.stringify(
      process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? "",
    ),
  },
});
