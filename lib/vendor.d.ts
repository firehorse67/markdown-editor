// Deep ESM entry points of the self-hosted Monaco build (lib/monaco-setup.ts).
// edcore.main.js re-exports the same API surface as the package root.
declare module "monaco-editor/esm/vs/editor/edcore.main.js" {
  export * from "monaco-editor";
}
declare module "monaco-editor/esm/vs/basic-languages/markdown/markdown.contribution.js";

declare module "markdown-it-texmath" {
  import MarkdownIt from "markdown-it";

  interface TexmathOptions {
    engine: unknown;
    delimiters?: string;
  }

  export default function markdownItTexmath(md: MarkdownIt, options?: TexmathOptions): void;
}

declare module "turndown" {
  interface TurndownRule {
    filter: string | string[] | ((node: unknown, options: unknown) => boolean);
    replacement: (content: string, node: unknown, options: unknown) => string;
  }

  interface TurndownOptions {
    bulletListMarker?: "-" | "+" | "*";
    codeBlockStyle?: "fenced" | "indented";
    headingStyle?: "atx" | "setext";
  }

  export default class TurndownService {
    constructor(options?: TurndownOptions);
    addRule(key: string, rule: TurndownRule): this;
    turndown(input: string | Node): string;
  }
}
declare module "monaco-editor/esm/vs/editor/editor.worker.js";
