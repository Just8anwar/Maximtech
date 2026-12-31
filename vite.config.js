import { defineConfig } from "vite";
import { html } from "./src/template.js";

export default defineConfig({
  base: "./",
  build: { target: "es2022", assetsInlineLimit: 2048, modulePreload: false, chunkSizeWarningLimit: 900 },
  plugins: [{ name: "page-text", transformIndexHtml: { order: "pre", handler: page => page.replace(/\{\{(\w+)\}\}/g, (_, k) => html[k].replace(/\{\{(\w+)\}\}/g, (_, j) => html[j])) } }],
});
