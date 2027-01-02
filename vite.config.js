import { readFileSync } from "node:fs";
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: { rollupOptions: { input: ["index.html", "play.html"] } },
  // Keep the original motion studies usable via file:// as well.
  plugins: [{
    name: "include-studies",
    generateBundle() {
      for (const fileName of ["studies.html", "study-art.js", "studies.js"]) {
        this.emitFile({ type: "asset", fileName, source: readFileSync(fileName) });
      }
    },
  }],
});
