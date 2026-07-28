import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));
const repositoryName = process.env.GITHUB_REPOSITORY?.split("/")[1];
const isProjectPage =
  process.env.GITHUB_ACTIONS === "true" &&
  repositoryName &&
  !repositoryName.endsWith(".github.io");

export default defineConfig({
  base: isProjectPage ? `/${repositoryName}/` : "/",
  root: resolve(projectRoot, "github-pages"),
  publicDir: resolve(projectRoot, "public"),
  plugins: [react()],
  css: {
    postcss: resolve(projectRoot, "postcss.config.mjs"),
  },
  build: {
    emptyOutDir: true,
    outDir: resolve(projectRoot, "dist-pages"),
  },
});
