"use client";

import { useEffect, useRef, useState } from "react";
import { FileType, X } from "lucide-react";
import { useFocusTrap } from "@/hooks/useFocusTrap";

interface PdfExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (options: {
    pageSize: string;
    orientation: string;
    margin: string;
  }) => void;
}

export function PdfExportModal({ isOpen, onClose, onConfirm }: PdfExportModalProps) {
  const [pageSize, setPageSize] = useState("A4");
  const [orientation, setOrientation] = useState("portrait");
  const [margin, setMargin] = useState("normal");

  const exportButtonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useFocusTrap(isOpen, panelRef);

  // Focus the export button when modal opens
  useEffect(() => {
    if (isOpen) {
      exportButtonRef.current?.focus();
    }
  }, [isOpen]);

  // Handle Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm({ pageSize, orientation, margin });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-modal flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-modal-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <div ref={panelRef} className="relative bg-bg-navbar border border-border-settings rounded-lg shadow-xl w-full max-w-md p-6 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border-settings mb-6">
          <div className="flex items-center gap-2 text-text-invert">
            <FileType size={20} className="text-plum" />
            <h2 id="pdf-modal-title" className="text-lg font-semibold">
              PDF Print Settings
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="text-text-muted hover:text-text-invert p-1 rounded hover:bg-bg-highlight transition-all cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Page Size */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider">
              Page Size
            </label>
            <div className="grid grid-cols-3 gap-2">
              {["A4", "letter", "legal"].map((size) => (
                <button
                  type="button"
                  key={size}
                  onClick={() => setPageSize(size)}
                  className={`py-2 px-3 text-sm rounded border transition-all capitalize cursor-pointer
                             ${
                               pageSize === size
                                 ? "bg-bg-highlight border-plum text-text-invert"
                                 : "bg-transparent border-border-settings text-text-muted hover:border-text-muted"
                             }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Orientation */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider">
              Orientation
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: "portrait", label: "Portrait" },
                { value: "landscape", label: "Landscape" },
              ].map((item) => (
                <button
                  type="button"
                  key={item.value}
                  onClick={() => setOrientation(item.value)}
                  className={`py-2 px-3 text-sm rounded border transition-all cursor-pointer
                             ${
                               orientation === item.value
                                 ? "bg-bg-highlight border-plum text-text-invert"
                                 : "bg-transparent border-border-settings text-text-muted hover:border-text-muted"
                             }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Margins */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider">
              Margins
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { value: "none", label: "None" },
                { value: "narrow", label: "Narrow" },
                { value: "normal", label: "Normal" },
                { value: "wide", label: "Wide" },
              ].map((item) => (
                <button
                  type="button"
                  key={item.value}
                  onClick={() => setMargin(item.value)}
                  className={`py-2 px-1 text-xs rounded border transition-all cursor-pointer
                             ${
                               margin === item.value
                                 ? "bg-bg-highlight border-plum text-text-invert"
                                 : "bg-transparent border-border-settings text-text-muted hover:border-text-muted"
                             }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex gap-3 pt-4 border-t border-border-settings">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-bg-navbar border border-border-settings hover:border-text-muted text-text-muted hover:text-text-invert py-2 px-4 rounded font-medium
                         transition-all active:scale-[0.97] cursor-pointer"
            >
              Cancel
            </button>
            <button
              ref={exportButtonRef}
              type="submit"
              className="flex-1 bg-plum hover:bg-plum-hover text-white py-2 px-4 rounded font-medium
                         transition-all active:scale-[0.97] shadow-sm cursor-pointer"
            >
              Open Print Dialog
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
