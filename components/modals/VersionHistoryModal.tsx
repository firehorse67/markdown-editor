"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import { useStore } from "@/stores/store";
import { useToast } from "@/components/ui/Toast";
import { getDocumentHistory, saveDocumentVersion } from "@/lib/history";
import { DocumentVersion } from "@/lib/types";
import { History, X } from "lucide-react";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { diffLines, summarizeDiff } from "@/lib/diff";

type VersionViewMode = "content" | "diff";

interface VersionHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function VersionHistoryModal({ isOpen, onClose }: VersionHistoryModalProps) {
  const currentDocument = useStore((state) => state.currentDocument);
  const updateDocumentBody = useStore((state) => state.updateDocumentBody);
  const persist = useStore((state) => state.persist);
  const { notify } = useToast();

  const [history, setHistory] = useState<DocumentVersion[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<DocumentVersion | null>(null);
  const [viewMode, setViewMode] = useState<VersionViewMode>("content");

  const diff = useMemo(() => {
    if (!selectedVersion || !currentDocument) return [];
    return diffLines(selectedVersion.body, currentDocument.body);
  }, [selectedVersion, currentDocument]);
  const diffStats = useMemo(() => summarizeDiff(diff), [diff]);

  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useFocusTrap(isOpen, panelRef);

  // Load history when opening modal
  useEffect(() => {
    if (isOpen && currentDocument) {
      Promise.resolve().then(() => {
        const versions = getDocumentHistory(currentDocument.id);
        setHistory(versions);
        setSelectedVersion(versions[0] || null);
        setViewMode("content");
      });
    }
  }, [isOpen, currentDocument]);

  // Handle Escape key and focus trap
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !currentDocument) return null;

  const handleRestore = () => {
    if (!selectedVersion) return;
    // Checkpoint the current body before overwriting it, so restoring
    // doesn't silently discard unsaved work.
    saveDocumentVersion(currentDocument.id, currentDocument.body, "Before restore");
    updateDocumentBody(selectedVersion.body);
    persist();
    notify("Document version restored successfully");
    onClose();
  };

  const formatTimestamp = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div
      className="fixed inset-0 z-modal flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-modal-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Container */}
      <div ref={panelRef} className="relative bg-bg-navbar border border-border-settings rounded-lg shadow-xl w-full max-w-4xl h-[80vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border-settings">
          <div className="flex items-center gap-2 text-text-invert">
            <History size={20} className="text-plum" />
            <h2 id="history-modal-title" className="text-lg font-semibold">
              Version History for &quot;{currentDocument.title}&quot;
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            onClick={onClose}
            aria-label="Close dialog"
            className="text-text-muted hover:text-text-invert p-1 rounded hover:bg-bg-highlight transition-all cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">
          {/* Left panel: List of checkpoints */}
          <div className="w-full md:w-1/3 border-b md:border-b-0 md:border-r border-border-settings overflow-y-auto p-4 space-y-2">
            <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">
              Saved Checkpoints
            </h3>
            {history.length === 0 ? (
              <p className="text-sm text-text-muted py-4">No checkpoints found.</p>
            ) : (
              history.map((ver) => (
                <button
                  key={ver.id}
                  onClick={() => setSelectedVersion(ver)}
                  className={`w-full text-left p-3 rounded border transition-all flex flex-col gap-1 cursor-pointer
                             ${
                               selectedVersion?.id === ver.id
                                 ? "bg-bg-highlight border-plum text-text-invert"
                                 : "bg-transparent border-border-settings hover:border-text-muted text-text-muted hover:text-text-invert"
                             }`}
                >
                  <div className="flex justify-between items-center w-full">
                    <span className="text-xs font-semibold uppercase px-1.5 py-0.5 rounded bg-black/30">
                      {ver.label}
                    </span>
                    <span className="text-[10px] opacity-70">
                      {formatTimestamp(ver.timestamp)}
                    </span>
                  </div>
                  <p className="text-xs truncate w-full opacity-80 font-mono mt-1">
                    {ver.body.substring(0, 80) || "(empty document)"}
                  </p>
                </button>
              ))
            )}
          </div>

          {/* Right panel: Preview & Actions */}
          <div className="flex-1 flex flex-col overflow-hidden bg-black/10">
            {selectedVersion ? (
              <>
                {/* Preview Toolbar */}
                <div className="flex flex-wrap gap-2 justify-between items-center p-3 border-b border-border-settings bg-black/20">
                  <div
                    className="inline-flex rounded border border-border-settings overflow-hidden"
                    role="group"
                    aria-label="Version view mode"
                  >
                    <button
                      onClick={() => setViewMode("content")}
                      aria-pressed={viewMode === "content"}
                      className={`px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        viewMode === "content"
                          ? "bg-plum text-white"
                          : "bg-transparent text-text-muted hover:text-text-invert"
                      }`}
                    >
                      Content
                    </button>
                    <button
                      onClick={() => setViewMode("diff")}
                      aria-pressed={viewMode === "diff"}
                      className={`px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        viewMode === "diff"
                          ? "bg-plum text-white"
                          : "bg-transparent text-text-muted hover:text-text-invert"
                      }`}
                    >
                      Diff vs current
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    {viewMode === "diff" && (
                      <span className="text-xs font-mono">
                        <span className="text-green-400">+{diffStats.added}</span>{" "}
                        <span className="text-red-400">-{diffStats.removed}</span>
                      </span>
                    )}
                    <button
                      onClick={handleRestore}
                      className="bg-plum hover:bg-plum-hover text-white py-1 px-3 rounded text-xs font-medium
                                 transition-all active:scale-[0.97] shadow-sm cursor-pointer"
                    >
                      Restore This Version
                    </button>
                  </div>
                </div>
                {/* Content / Diff View */}
                {viewMode === "content" ? (
                  <div className="flex-1 overflow-auto p-4 font-mono text-xs text-text-muted whitespace-pre-wrap select-text selection:bg-plum selection:text-white">
                    {selectedVersion.body || "(empty document)"}
                  </div>
                ) : (
                  <div className="flex-1 overflow-auto p-4 font-mono text-xs select-text">
                    {diffStats.added === 0 && diffStats.removed === 0 ? (
                      <p className="text-text-muted">
                        This checkpoint is identical to the current document.
                      </p>
                    ) : (
                      diff.map((line, index) => (
                        <div
                          key={index}
                          className={`whitespace-pre-wrap ${
                            line.type === "add"
                              ? "bg-green-500/10 text-green-300"
                              : line.type === "remove"
                              ? "bg-red-500/10 text-red-300"
                              : "text-text-muted"
                          }`}
                        >
                          <span aria-hidden="true" className="select-none opacity-60">
                            {line.type === "add" ? "+ " : line.type === "remove" ? "- " : "  "}
                          </span>
                          {line.text || " "}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-text-muted text-sm">
                Select a version on the left to preview it
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
