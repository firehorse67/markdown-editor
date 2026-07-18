"use client";

import { useEffect, useState, useRef } from "react";
import { useStore } from "@/stores/store";
import { renderMarkdown } from "@/lib/markdown";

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

    Promise.all([renderMarkdown(body), import("dompurify")]).then(
      ([rawHtml, DOMPurify]) => {
        if (cancelled) return;

        const purifier = DOMPurify.default;
        purifier.addHook("afterSanitizeAttributes", (node) => {
          if (node.tagName === "A" && node.getAttribute("target")) {
            node.setAttribute("rel", "noopener noreferrer");
          }
        });

        const clean = purifier.sanitize(rawHtml, {
          USE_PROFILES: { html: true, mathMl: true, svg: true },
          ADD_ATTR: ["target", "class", "data-line-start", "data-line-end"],
          FORBID_TAGS: ["script", "style"],
        });

        purifier.removeHook("afterSanitizeAttributes");
        setSanitizedHtml(clean);
      }
    );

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

      container.scrollTop = target.offsetTop;
      return;
    }

    container.scrollTop = scrollHeight * editorScrollPercent;
  }, [editorScrollPercent, editorTopLine, sanitizedHtml, enableScrollSync]);

  // Render Mermaid diagrams dynamically
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const mermaidElements = container.querySelectorAll(".mermaid");
    if (mermaidElements.length === 0) return;

    let active = true;

    import("mermaid").then(({ default: mermaid }) => {
      if (!active) return;

      mermaid.initialize({
        startOnLoad: false,
        theme: enableNightMode ? "dark" : "default",
        securityLevel: "loose",
      });

      mermaidElements.forEach((el) => {
        el.removeAttribute("data-processed");
      });

      mermaid.run({
        nodes: Array.from(mermaidElements) as HTMLElement[],
      }).catch((err) => {
        console.error("Mermaid rendering failed:", err);
      });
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
