import { replaceExtension, sanitizeDownloadFilename } from "@/lib/document";
import { HIGHLIGHT_EXPORT_CSS } from "@/lib/export-highlight-css";

const STYLED_EXPORT_CSS = `
  body {
    font-family: Georgia, Cambria, serif;
    font-size: 14px;
    line-height: 1.7;
    color: #373D49;
    max-width: 800px;
    margin: 0 auto;
    padding: 2rem;
  }
  h1, h2, h3, h4, h5, h6 {
    font-family: "Source Sans Pro", "Helvetica Neue", Helvetica, Arial, sans-serif;
    font-weight: 600;
    margin-top: 1.5em;
    margin-bottom: 0.5em;
  }
  h1 { font-size: 2em; }
  h2 { font-size: 1.5em; }
  h3 { font-size: 1.25em; }
  a { color: #35D7BB; text-decoration: none; }
  a:hover { text-decoration: underline; }
  code {
    font-family: "Ubuntu Mono", Monaco, monospace;
    background: #F5F7FA;
    padding: 0.2em 0.4em;
    border-radius: 3px;
  }
  pre {
    background: #F5F7FA;
    padding: 1em;
    border-radius: 3px;
    overflow-x: auto;
  }
  .hljs {
    display: block;
    overflow-x: auto;
    padding: 0;
    color: #333;
  }
  pre code { background: none; padding: 0; }
  blockquote {
    border-left: 3px solid #A0AABF;
    padding-left: 1em;
    margin-left: 0;
    font-style: italic;
    color: #666;
  }
  table {
    border-collapse: collapse;
    width: 100%;
  }
  th, td {
    border: 1px solid #E8E8E8;
    padding: 0.5em;
    text-align: left;
  }
  th {
    background: #F5F7FA;
    font-weight: 600;
  }
  #preview .table {
    width: auto;
  }
  img {
    max-width: 100%;
    height: auto;
  }
  .katex-display {
    overflow-x: auto;
    overflow-y: hidden;
  }
`;

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function getExportFilename(title: string | undefined, extension: string): string {
  const safeTitle = sanitizeDownloadFilename(title?.trim() || "document");
  return sanitizeDownloadFilename(replaceExtension(safeTitle, extension));
}

/**
 * Builds the CSS to inline into an exported document. Everything is sourced
 * from the app's own bundle — no third-party (cdnjs) requests — so exports are
 * portable and private. The heavy KaTeX stylesheet (fonts inlined as data URIs)
 * is dynamically imported and only included when the rendered HTML actually
 * contains math, keeping non-math exports small.
 */
export async function buildExportStyleContent(
  html: string,
  styled?: boolean
): Promise<string> {
  if (!styled) return "";

  let css = STYLED_EXPORT_CSS;

  // highlight.js emits `hljs-*` token classes only when a language was matched.
  if (/\bhljs-/.test(html)) {
    css += HIGHLIGHT_EXPORT_CSS;
  }

  // KaTeX wraps rendered math in elements with the `katex` class.
  if (/class="[^"]*\bkatex\b/.test(html)) {
    const { KATEX_EXPORT_CSS } = await import("@/lib/export-katex-css");
    css += KATEX_EXPORT_CSS;
  }

  return css;
}

export function renderHtmlDocument({
  title,
  html,
  styleContent,
}: {
  title?: string;
  html: string;
  styleContent?: string;
}): string {
  const styleTag = styleContent ? `<style>${styleContent}</style>` : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title || "Document")}</title>
  ${styleTag}
</head>
<body id="preview">
${html}
</body>
</html>`;
}
