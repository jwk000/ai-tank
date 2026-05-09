import { defineConfig } from "vite";

export default defineConfig({
    root: ".",
    server: {
        port: 5173,
        strictPort: true,
        host: "localhost"
    },
    preview: {
        port: 4173,
        strictPort: true
    },
    build: {
        outDir: "dist",
        target: "es2022",
        sourcemap: true
    }
});
