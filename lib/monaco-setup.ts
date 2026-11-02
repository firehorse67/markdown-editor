// Self-hosted Monaco.
//
// @monaco-editor/react downloads Monaco from cdn.jsdelivr.net at runtime by
// default. That made the editor depend on a third-party CDN (privacy +
// availability), broke the offline PWA (the service worker only caches
// same-origin files), and forced the CSP to allow jsdelivr plus 'unsafe-eval'
// (Monaco's AMD loader uses `new Function`). Pointing the loader at the bundled
// ESM build removes all of that, and lets monaco-vim share this same instance
// instead of pulling in a second copy.
//
// Import this module for its side effects before rendering <Editor>. It must
// only run in the browser (the editor is loaded with `ssr: false`).
import { loader } from "@monaco-editor/react";
// Full standalone editor (find widget, folding, etc. + their CSS) and its API,
// without the ~80 language contributions that editor.main.js would register.
import * as monaco from "monaco-editor/esm/vs/editor/edcore.main.js";
// The only language the app uses; its tokenizer is lazy-loaded on first use.
import "monaco-editor/esm/vs/basic-languages/markdown/markdown.contribution.js";

if (typeof self !== "undefined") {
  self.MonacoEnvironment = {
    // Markdown has no language service, so the generic editor worker (diffing,
    // link detection, word completion) is the only one ever requested.
    // Pre-bundled by scripts/build-monaco-worker.mjs (runs on predev/prebuild).
    getWorker() {
      return new Worker("/monaco/editor.worker.js");
    },
  };
}

loader.config({ monaco });
