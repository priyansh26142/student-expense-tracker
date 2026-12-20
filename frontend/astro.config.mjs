import { defineConfig } from "astro/config";
import amplify from "@aws-amplifygen3/adapter-astro";
import vite from "./vite.config.js";

export default defineConfig({
  output: "server",
  adapter: amplify(),
  vite
});
