"use client";

import { useMemo } from "react";
import { useStore } from "@/stores/store";
import { generateOutline, OutlineItem } from "@/lib/outline";

export function OutlineList() {
  const currentDocument = useStore((state) => state.currentDocument);
  const editorInstance = useStore((state) => state.editorInstance);

  const outline = useMemo(() => {
    return currentDocument ? generateOutline(currentDocument.body) : [];
  }, [currentDocument]);

  const handleItemClick = (item: OutlineItem) => {
    // Scroll the Monaco Editor
    if (editorInstance) {
      editorInstance.revealLineInCenter(item.line + 1);
      editorInstance.setPosition({ lineNumber: item.line + 1, column: 1 });
      editorInstance.focus();
    }

    // Scroll the preview pane
    const element = document.getElementById(item.id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  if (outline.length === 0) {
    return (
      <div className="py-4 text-center">
        <p className="text-text-muted text-xs">No headings found</p>
      </div>
    );
  }

  return (
    <div className="py-2 space-y-1 max-h-[40vh] overflow-y-auto custom-scrollbar">
      {outline.map((item) => {
        // Indentation class depending on heading level
        const indentClass =
          item.level === 1
            ? "pl-2"
            : item.level === 2
            ? "pl-5"
            : item.level === 3
            ? "pl-8"
            : item.level === 4
            ? "pl-11"
            : "pl-14";

        const textClass =
          item.level === 1
            ? "font-semibold text-text-invert"
            : "font-normal text-text-muted";

        return (
          <button
            key={`${item.id}-${item.line}`}
            onClick={() => handleItemClick(item)}
            className={`w-full text-left py-1 pr-2 rounded text-xs hover:bg-bg-highlight hover:text-text-invert
                       transition-all active:scale-[0.98] truncate block cursor-pointer ${indentClass} ${textClass}`}
          >
            {item.text}
          </button>
        );
      })}
    </div>
  );
}
