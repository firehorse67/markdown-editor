// Bundles Monaco's generic editor worker from the local monaco-editor package
// into public/monaco/editor.worker.js, so the self-hosted editor (see
// lib/monaco-setup.ts) can start its worker same-origin with no CDN.
//
// Turbopack copies `new Worker(new URL(..., import.meta.url))` targets as raw
// assets instead of bundling them, and the worker entry has dozens of bare
// imports, so it is pre-bundled here instead. Runs automatically before
// `npm run dev` and `npm run build` (predev/prebuild). Output is gitignored.

import { build } from "esbuild";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outfile = path.join(root, "public/monaco/editor.worker.js");

mkdirSync(path.dirname(outfile), { recursive: true });

await build({
  entryPoints: [path.join(root, "node_modules/monaco-editor/esm/vs/editor/editor.worker.js")],
  outfile,
  bundle: true,
  // Classic (non-module) worker: avoids depending on the server sending a
  // JavaScript MIME type for module workers.
  format: "iife",
  platform: "browser",
  target: "es2020",
  minify: true,
  legalComments: "none",
  logLevel: "warning",
});

console.log(`Wrote ${path.relative(root, outfile)}`);
