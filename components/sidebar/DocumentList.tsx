"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/stores/store";
import { FileText, Search, GripVertical } from "lucide-react";

// Show the filter box only once the list is long enough to warrant it, keeping
// the sidebar quiet for users with just a few documents.
const SEARCH_THRESHOLD = 4;

export function DocumentList() {
  const documents = useStore((state) => state.documents);
  const currentDocument = useStore((state) => state.currentDocument);
  const selectDocument = useStore((state) => state.selectDocument);
  const reorderDocuments = useStore((state) => state.reorderDocuments);

  const [query, setQuery] = useState("");
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);

  const showSearch = documents.length >= SEARCH_THRESHOLD;
  const trimmedQuery = query.trim().toLowerCase();
  const isFiltering = trimmedQuery.length > 0;

  const filtered = useMemo(() => {
    if (!isFiltering) return documents;
    return documents.filter((doc) =>
      doc.title.toLowerCase().includes(trimmedQuery)
    );
  }, [documents, isFiltering, trimmedQuery]);

  // Reordering by dragging only makes sense against the full, unfiltered list.
  const canReorder = !isFiltering && documents.length > 1;

  const handleDrop = (targetId: string) => {
    if (draggingId && draggingId !== targetId) {
      reorderDocuments(draggingId, targetId);
    }
    setDraggingId(null);
    setDropTargetId(null);
  };

  return (
    <div className="space-y-2">
      {showSearch && (
        <div className="relative">
          <Search
            size={14}
            className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-text-muted"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter documents"
            aria-label="Filter documents by title"
            className="w-full rounded bg-bg-highlight/60 py-1.5 pl-7 pr-2 text-sm text-text-invert
                       placeholder:text-text-muted
                       focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-plum"
          />
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="px-3 py-2 text-xs text-text-muted">
          No documents match &quot;{query.trim()}&quot;
        </p>
      ) : (
        <ul className="space-y-1">
          {filtered.map((doc) => {
            const isActive = currentDocument?.id === doc.id;
            const isDropTarget = dropTargetId === doc.id && draggingId !== doc.id;

            return (
              <li
                key={doc.id}
                draggable={canReorder}
                onDragStart={
                  canReorder ? () => setDraggingId(doc.id) : undefined
                }
                onDragEnd={() => {
                  setDraggingId(null);
                  setDropTargetId(null);
                }}
                onDragOver={
                  canReorder
                    ? (e) => {
                        e.preventDefault();
                        if (dropTargetId !== doc.id) setDropTargetId(doc.id);
                      }
                    : undefined
                }
                onDrop={canReorder ? () => handleDrop(doc.id) : undefined}
                className={draggingId === doc.id ? "opacity-50" : ""}
              >
                <button
                  onClick={() => selectDocument(doc.id)}
                  className={`group flex w-full items-center gap-2 rounded px-3 py-2 text-left text-sm transition-colors ${
                    isActive
                      ? "bg-bg-highlight text-text-invert"
                      : "text-dropdown-link hover:bg-bg-highlight/50"
                  } ${isDropTarget ? "ring-1 ring-plum" : ""}`}
                >
                  {canReorder ? (
                    <GripVertical
                      size={14}
                      className="shrink-0 cursor-grab text-text-muted opacity-0 transition-opacity group-hover:opacity-100"
                      aria-hidden="true"
                    />
                  ) : (
                    <FileText size={16} className="shrink-0" />
                  )}
                  <span className="truncate">{doc.title}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
