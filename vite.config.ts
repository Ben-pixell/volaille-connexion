import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import type { Plugin } from "vite";

// Plugin to inline critical CSS and defer non-critical CSS
const inlineCriticalCss = (): Plugin => ({
  name: 'inline-critical-css',
  apply: 'build',
  transformIndexHtml(html) {
    // Make CSS non-render-blocking using media="print" trick
    // This loads CSS asynchronously and then applies it
    return html.replace(
      /<link([^>]*rel="stylesheet"[^>]*href="([^"]*)"[^>]*)>/g,
      (match, attrs, href) => {
        return `<link${attrs} media="print" onload="this.media='all'; this.onload=null;"><noscript><link rel="stylesheet" href="${href}"></noscript>`;
      }
    );
  }
});

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    mode === 'development' && componentTagger(),
    mode === 'production' && inlineCriticalCss(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
