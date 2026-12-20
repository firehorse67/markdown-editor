"use client";

import { useEffect, useState, useRef } from "react";
import { useStore } from "@/stores/store";
import { renderMarkdown } from "@/lib/markdown";
import { sanitizeMarkdownHtml } from "@/lib/sanitize";

// Serializes Mermaid renders across effect runs (see the Mermaid effect below).
let mermaidQueue: Promise<void> = Promise.resolve();

export function MarkdownPreview() {
  const containerRef = useRef<HTMLDivElement>(null);
  const currentDocument = useStore((state) => state.currentDocument);
  const enableScrollSync = useStore((state) => state.settings.enableScrollSync);
  const enableNightMode = useStore((state) => state.settings.enableNightMode);
  const editorScrollPercent = useStore((state) => state.editorScrollPercent);
  const editorTopLine = useStore((state) => state.editorTopLine);
  const [sanitizedHtml, setSanitizedHtml] = useState("");

  useEffect(() => {
    const body = currentDocument?.body;
    if (!body) {
      return;
    }

    let cancelled = false;

    renderMarkdown(body)
      // In this tab, a link would replace the editor.
      .then((html) => sanitizeMarkdownHtml(html, { linksInNewTab: true }))
      .then((clean) => {
        if (cancelled) return;
        setSanitizedHtml(clean);
      });

    return () => {
      cancelled = true;
    };
  }, [currentDocument?.body]);

  // Scroll sync with editor
  useEffect(() => {
    if (!enableScrollSync || !containerRef.current) return;

    const container = containerRef.current;
    const scrollHeight = container.scrollHeight - container.clientHeight;

    if (editorScrollPercent > 0.98) {
      container.scrollTop = scrollHeight;
      return;
    }

    const lineAnchors = Array.from(
      container.querySelectorAll<HTMLElement>("[data-line-start]")
    );

    if (lineAnchors.length > 0) {
      let target = lineAnchors[0];

      for (const anchor of lineAnchors) {
        const startLine = Number(anchor.dataset.lineStart || "0");
        if (startLine <= editorTopLine) {
          target = anchor;
        } else {
          break;
        }
      }

      // Use rect deltas rather than offsetTop: the container is position:static,
      // so an anchor's offsetTop is measured from the nearest positioned
      // ancestor (the outer layout wrapper), not the scroll container's content
      // origin — which would overshoot by the navbar/title-bar height.
      const containerRect = container.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      container.scrollTop += targetRect.top - containerRect.top;
      return;
    }

    container.scrollTop = scrollHeight * editorScrollPercent;
  }, [editorScrollPercent, editorTopLine, sanitizedHtml, enableScrollSync]);

  // Render Mermaid diagrams dynamically
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    if (!container.querySelector(".mermaid")) return;

    let active = true;

    // Mermaid's renderer is not reentrant (diagram data lives in module-level
    // state, and IDs are time-based), so overlapping mermaid.run() calls —
    // one per keystroke while typing — corrupt each other and throw. Queue
    // renders one at a time; a queued render whose preview has since been
    // replaced is skipped, so a burst of keystrokes collapses to one render.
    mermaidQueue = mermaidQueue.then(async () => {
      if (!active) return;
      const { default: mermaid } = await import("mermaid");
      if (!active) return;

      mermaid.initialize({
        startOnLoad: false,
        theme: enableNightMode ? "dark" : "default",
        // Default ("strict") sanitizes diagram-embedded HTML/click handlers.
        // Imported documents can contain arbitrary mermaid source, so this
        // must not be loosened.
      });

      const nodes = Array.from(container.querySelectorAll<HTMLElement>(".mermaid"));
      nodes.forEach((el) => el.removeAttribute("data-processed"));

      await mermaid.run({ nodes });
    }).catch((err) => {
      // Swallowing here also keeps the queue alive for the next render.
      if (active) console.error("Mermaid rendering failed:", err);
    });

    return () => {
      active = false;
    };
  }, [sanitizedHtml, enableNightMode]);

  if (!currentDocument?.body) {
    return (
      <div
        id="preview"
        data-testid="preview-pane"
        className={`h-full flex items-center justify-center ${
          enableNightMode ? 'bg-[#1e1e1e]' : 'bg-transparent'
        }`}
      >
        <p className="text-text-muted text-sm">Start typing to see a preview</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      id="preview"
      data-testid="preview-pane"
      className={`preview-html h-full overflow-auto p-6 ${
        enableNightMode ? 'dark bg-[#1e1e1e]' : 'bg-transparent'
      }`}
      dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
    />
  );
}
