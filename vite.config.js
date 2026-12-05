import { defineConfig } from "vite";

// Production build never needs the HTTPS plugin. For phone dev over the
// network, run `npm run dev` and set MYPERINTANG_HTTP=0 with the plugin
// installed locally if required — the deployed site is always HTTPS via
// GitHub Pages.
const useHttp = !!process.env.MYPERINTANG_HTTP;

export default defineConfig({
  base: "./",
  server: { port: 5173, host: true },
  build: { target: "es2020" },
  worker: { format: "es" },
});
