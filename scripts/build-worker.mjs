// Bundles the analysis Web Worker into public/ as a classic script.
// Turbopack doesn't bundle `new Worker(new URL(...))` yet, so we do it here.
import { build, context } from "esbuild";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const watch = process.argv.includes("--watch");

const options = {
  entryPoints: [`${root}src/workers/analyzer.worker.ts`],
  outfile: `${root}public/analyzer.worker.js`,
  bundle: true,
  format: "iife",
  platform: "browser",
  target: "es2020",
  minify: !watch,
  sourcemap: watch ? "inline" : false,
  alias: { "@": `${root}src` },
  logLevel: "info",
  legalComments: "none",
};

if (watch) {
  const ctx = await context(options);
  await ctx.watch();
} else {
  await build(options);
}
