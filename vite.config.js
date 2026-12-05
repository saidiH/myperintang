import { defineConfig } from "vite";
import basicSsl from "@vitejs/plugin-basic-ssl";

// MYPERINTANG_HTTP=1 runs plain HTTP (localhost is a secure context anyway,
// so camera works); default is HTTPS for phone access over the network.
const useHttp = !!process.env.MYPERINTANG_HTTP;

export default defineConfig({
  base: "./",
  plugins: useHttp ? [] : [basicSsl()],
  server: { port: 5173, host: true },
  build: { target: "es2020" },
  worker: { format: "es" },
});
