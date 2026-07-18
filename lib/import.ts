"use client";

import {
  isHtmlFilename,
  isMarkdownFilename,
  stripKnownExtension,
} from "@/lib/document";

interface ImportedDocument {
  body: string;
  title: string;
}

async function convertHtmlToMarkdown(html: string): Promise<string> {
  const { default: TurndownService } = await import("turndown");
  const turndown = new TurndownService({
    bulletListMarker: "-",
    codeBlockStyle: "fenced",
    headingStyle: "atx",
  });
  turndown.addRule("strikethrough", {
    filter: ["del", "s", "strike"] as unknown as string,
    replacement(content: string) {
      return `~~${content}~~`;
    },
  });
  return turndown.turndown(html).trim();
}

let sharedWorker: Worker | null = null;

function getPdfWorker(): Worker {
  if (!sharedWorker) {
    sharedWorker = new Worker(
      new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url),
      { type: "module" }
    );
  }
  return sharedWorker;
}

async function extractTextFromPdf(file: File): Promise<string> {
  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerPort = getPdfWorker();

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });

  try {
    const pdf = await loadingTask.promise;
    const pages: string[] = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      if (pageText) pages.push(pageText);
    }

    return pages.join("\n\n---\n\n");
  } finally {
    loadingTask.destroy();
  }
}

export async function importDocumentFile(file: File): Promise<ImportedDocument> {
  if (isMarkdownFilename(file.name)) {
    return {
      body: await file.text(),
      title: stripKnownExtension(file.name),
    };
  }

  if (isHtmlFilename(file.name) || file.type === "text/html") {
    const html = await file.text();
    return {
      body: await convertHtmlToMarkdown(html),
      title: stripKnownExtension(file.name),
    };
  }

  if (file.name.toLowerCase().endsWith(".pdf") || file.type === "application/pdf") {
    const body = await extractTextFromPdf(file);
    return {
      body,
      title: stripKnownExtension(file.name),
    };
  }

  if (file.name.toLowerCase().endsWith(".json") || file.type === "application/json") {
    const text = await file.text();
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error("Invalid JSON file");
    }

    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const obj = parsed as Record<string, unknown>;
      const body =
        typeof obj.content === "string" ? obj.content :
        typeof obj.body === "string" ? obj.body :
        typeof obj.markdown === "string" ? obj.markdown :
        JSON.stringify(parsed, null, 2);
      const title =
        typeof obj.title === "string" ? obj.title :
        stripKnownExtension(file.name);
      return { body, title };
    }

    return {
      body: JSON.stringify(parsed, null, 2),
      title: stripKnownExtension(file.name),
    };
  }

  throw new Error("Please choose a .md, .txt, .markdown, .html, .htm, .pdf, or .json file");
}
