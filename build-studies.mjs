// The offline studies load a classic script, while the game imports the TS module.
import { readFileSync, writeFileSync } from "node:fs";
import { transformWithEsbuild } from "vite";

const source = "src/sketch.ts";
const { code } = await transformWithEsbuild(readFileSync(source, "utf8"), source, {
  format: "iife",
  globalName: "studyArt",
  target: "es2022",
});
writeFileSync("study-art.js", code);
