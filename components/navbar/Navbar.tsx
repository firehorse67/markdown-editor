"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useStore } from "@/stores/store";
import { useToast } from "@/components/ui/Toast";
import { useImageUpload } from "@/hooks/useImageUpload";
import { importDocumentFile } from "@/lib/import";
import { buildExportStyleContent, getExportFilename, renderHtmlDocument } from "@/lib/export";
import { sanitizeMarkdownHtml } from "@/lib/sanitize";
import { PdfExportModal } from "@/components/modals/PdfExportModal";
import {
  Menu,
  Eye,
  EyeOff,
  Settings,
  Download,
  FileText,
  FileCode,
  FileType,
  Maximize2,
  Upload,
  ImagePlus,
  HelpCircle,
} from "lucide-react";

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function Navbar() {
  const toggleSidebar = useStore((state) => state.toggleSidebar);
  const toggleSettings = useStore((state) => state.toggleSettings);
  const togglePreview = useStore((state) => state.togglePreview);
  const previewVisible = useStore((state) => state.previewVisible);
  const currentDocument = useStore((state) => state.currentDocument);
  const createImportedDocument = useStore((state) => state.createImportedDocument);
  const insertMarkdownAtCursor = useStore((state) => state.insertMarkdownAtCursor);
  const setZenMode = useStore((state) => state.setZenMode);
  const toggleShortcuts = useStore((state) => state.toggleShortcuts);
  const deferredPrompt = useStore((state) => state.deferredPrompt);
  const setDeferredPrompt = useStore((state) => state.setDeferredPrompt);
  const { notify } = useToast();
  const { upload } = useImageUpload();

  const [exportOpen, setExportOpen] = useState(false);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && exportOpen) setExportOpen(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [exportOpen]);

  const handleMarkdownExport = useCallback(() => {
    if (!currentDocument) return;
    setExportOpen(false);
    const blob = new Blob([currentDocument.body], { type: "text/markdown;charset=utf-8" });
    triggerDownload(blob, getExportFilename(currentDocument.title, "md"));
    notify("Exported as Markdown");
  }, [currentDocument, notify]);

  const handleHtmlExport = useCallback(async (styled: boolean) => {
    if (!currentDocument) return;
    setExportOpen(false);
    notify(styled ? "Preparing Styled HTML..." : "Preparing HTML...");
    try {
      const { renderMarkdown } = await import("@/lib/markdown");
      const rawHtml = await renderMarkdown(currentDocument.body);
      const html = await sanitizeMarkdownHtml(rawHtml);
      const styleContent = await buildExportStyleContent(html, styled);
      const fullHtml = renderHtmlDocument({ title: currentDocument.title, html, styleContent });
      const blob = new Blob([fullHtml], { type: "text/html;charset=utf-8" });
      triggerDownload(blob, getExportFilename(currentDocument.title, "html"));
      notify(styled ? "Exported as Styled HTML" : "Exported as HTML");
    } catch {
      notify("HTML export failed — please try again");
    }
  }, [currentDocument, notify]);

  const handlePdfExport = useCallback(async (options: {
    pageSize: string;
    orientation: string;
    margin: string;
  }) => {
    if (!currentDocument) return;
    notify("Opening print dialog...");
    try {
      const { renderMarkdown } = await import("@/lib/markdown");
      const rawHtml = await renderMarkdown(currentDocument.body);
      const cleanHtml = await sanitizeMarkdownHtml(rawHtml);

      const marginMap: Record<string, string> = {
        none: "0",
        narrow: "10mm",
        normal: "20mm",
        wide: "30mm",
      };
      const marginVal = marginMap[options.margin] || "20mm";

      const layoutStyles = `
        <style type="text/css" media="print">
          @page {
            size: ${options.pageSize} ${options.orientation};
            margin: ${marginVal};
          }
        </style>
      `;

      const styleContent = await buildExportStyleContent(cleanHtml, true);
      const fullHtml = renderHtmlDocument({ title: currentDocument.title, html: cleanHtml, styleContent });
      const styledHtml = fullHtml.replace("</head>", `${layoutStyles}</head>`);
      const printHtml = styledHtml.replace(
        "</body>",
        `<script>window.addEventListener('load',function(){window.print();});<\/script></body>`
      );
      
      const blob = new Blob([printHtml], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      const win = window.open(url, "_blank");
      if (!win) notify("Allow popups to export as PDF");
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch {
      notify("PDF export failed — please try again");
    }
  }, [currentDocument, notify]);

  const handleJsonExport = useCallback(() => {
    if (!currentDocument) return;
    setExportOpen(false);
    const data = { title: currentDocument.title, content: currentDocument.body };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    triggerDownload(blob, getExportFilename(currentDocument.title, "json"));
    notify("Exported as JSON");
  }, [currentDocument, notify]);

  const handleInstallApp = useCallback(async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  }, [deferredPrompt, setDeferredPrompt]);

  const handleImportSelection = useCallback(async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const imported = await importDocumentFile(file);
      createImportedDocument(imported.title, imported.body);
      notify(`Imported "${file.name}"`);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Failed to import file");
    }
  }, [createImportedDocument, notify]);

  const handleImageSelection = useCallback(async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const result = await upload(file);
    if (result) insertMarkdownAtCursor(`\n${result.markdown}\n`);
  }, [upload, insertMarkdownAtCursor]);

  return (
    <nav className="h-14 bg-bg-navbar flex items-center justify-between px-4 z-navbar">
      {/* Left side */}
      <div className="flex items-center gap-4">
        <button
          onClick={toggleSidebar}
          aria-label="Toggle sidebar"
          className="text-text-invert hover:text-plum transition-all active:scale-[0.97]
                     focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-plum focus-visible:ring-offset-2 focus-visible:ring-offset-bg-navbar rounded"
        >
          <Menu size={24} />
        </button>
        <span className="text-plum font-bold text-xl tracking-wide hidden sm:block">
          MARKDOWN
        </span>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-2">
        {deferredPrompt && (
          <button
            onClick={handleInstallApp}
            aria-label="Install App"
            title="Install App"
            className="bg-plum hover:bg-plum-hover text-white transition-all active:scale-[0.97] px-3 py-2
                       flex items-center gap-1 text-sm rounded font-medium shadow-sm cursor-pointer"
          >
            <Download size={18} />
            <span className="hidden md:inline">Install App</span>
          </button>
        )}
        <button
          onClick={() => importInputRef.current?.click()}
          aria-label="Import file"
          title="Import file"
          className="text-text-invert hover:text-plum transition-all active:scale-[0.97] px-3 py-2
                     flex items-center gap-1 text-sm rounded
                     focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-plum focus-visible:ring-offset-2 focus-visible:ring-offset-bg-navbar"
        >
          <Upload size={18} />
          <span className="hidden sm:inline">Import</span>
        </button>

        <button
          onClick={() => imageInputRef.current?.click()}
          aria-label="Insert image"
          title="Insert image"
          className="text-text-invert hover:text-plum transition-all active:scale-[0.97] px-3 py-2
                     flex items-center gap-1 text-sm rounded
                     focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-plum focus-visible:ring-offset-2 focus-visible:ring-offset-bg-navbar"
        >
          <ImagePlus size={18} />
          <span className="hidden sm:inline">Image</span>
        </button>

        {/* Export dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setExportOpen(!exportOpen)}
            aria-expanded={exportOpen}
            aria-haspopup="menu"
            aria-label="Export document"
            className="text-text-invert hover:text-plum transition-all active:scale-[0.97] px-3 py-2
                       flex items-center gap-1 text-sm rounded
                       focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-plum focus-visible:ring-offset-2 focus-visible:ring-offset-bg-navbar"
          >
            <Download size={18} />
            <span className="hidden sm:inline">Export as</span>
          </button>
          {exportOpen && (
            <div
              role="menu"
              aria-label="Export formats"
              className="absolute right-0 top-full mt-1 bg-bg-navbar rounded-sm shadow-lg py-1 min-w-[150px] animate-fade-in"
            >
              <button
                role="menuitem"
                onClick={handleMarkdownExport}
                className="w-full px-4 py-2 text-left text-text-invert hover:bg-bg-highlight
                           flex items-center gap-2 text-sm
                           focus-visible:outline-hidden focus-visible:bg-bg-highlight"
              >
                <FileText size={16} />
                Markdown
              </button>
              <button
                role="menuitem"
                onClick={() => handleHtmlExport(false)}
                className="w-full px-4 py-2 text-left text-text-invert hover:bg-bg-highlight
                           flex items-center gap-2 text-sm
                           focus-visible:outline-hidden focus-visible:bg-bg-highlight"
              >
                <FileCode size={16} />
                HTML
              </button>
              <button
                role="menuitem"
                onClick={() => handleHtmlExport(true)}
                className="w-full px-4 py-2 text-left text-text-invert hover:bg-bg-highlight
                           flex items-center gap-2 text-sm
                           focus-visible:outline-hidden focus-visible:bg-bg-highlight"
              >
                <FileCode size={16} />
                Styled HTML
              </button>
              <button
                role="menuitem"
                onClick={() => {
                  setExportOpen(false);
                  setPdfModalOpen(true);
                }}
                className="w-full px-4 py-2 text-left text-text-invert hover:bg-bg-highlight
                           flex items-center gap-2 text-sm
                           focus-visible:outline-hidden focus-visible:bg-bg-highlight cursor-pointer"
              >
                <FileType size={16} />
                PDF
              </button>
              <button
                role="menuitem"
                onClick={handleJsonExport}
                className="w-full px-4 py-2 text-left text-text-invert hover:bg-bg-highlight
                           flex items-center gap-2 text-sm
                           focus-visible:outline-hidden focus-visible:bg-bg-highlight"
              >
                <FileText size={16} />
                JSON
              </button>
            </div>
          )}
        </div>

        <button
          onClick={togglePreview}
          aria-label={previewVisible ? "Hide preview" : "Show preview"}
          title={previewVisible ? "Hide preview" : "Show preview"}
          aria-pressed={previewVisible}
          className="text-text-invert hover:text-plum transition-all active:scale-[0.97] p-2 rounded
                     focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-plum focus-visible:ring-offset-2 focus-visible:ring-offset-bg-navbar"
        >
          {previewVisible ? <Eye size={20} /> : <EyeOff size={20} />}
        </button>

        <button
          onClick={() => setZenMode(true)}
          aria-label="Enter zen mode"
          title="Zen mode (⌘⇧Z)"
          className="text-text-invert hover:text-plum transition-all active:scale-[0.97] p-2 rounded
                     focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-plum focus-visible:ring-offset-2 focus-visible:ring-offset-bg-navbar"
        >
          <Maximize2 size={20} />
        </button>

        <button
          onClick={toggleSettings}
          aria-label="Open settings"
          title="Settings"
          className="text-text-invert hover:text-plum transition-all active:scale-[0.97] p-2 rounded
                     focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-plum focus-visible:ring-offset-2 focus-visible:ring-offset-bg-navbar"
        >
          <Settings size={20} />
        </button>

        <button
          onClick={toggleShortcuts}
          title="Keyboard shortcuts (?)"
          aria-label="Keyboard shortcuts"
          className="text-text-invert hover:text-plum transition-all active:scale-[0.97] p-2 rounded
                     focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-plum focus-visible:ring-offset-2 focus-visible:ring-offset-bg-navbar"
        >
          <HelpCircle size={20} />
        </button>
      </div>

      <input
        ref={importInputRef}
        type="file"
        accept=".md,.markdown,.txt,.html,.htm,.pdf,.json,text/plain,text/markdown,text/html,application/pdf,application/json"
        data-testid="document-import-input"
        className="hidden"
        onChange={handleImportSelection}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        data-testid="image-import-input"
        className="hidden"
        onChange={handleImageSelection}
      />
      <PdfExportModal
        isOpen={pdfModalOpen}
        onClose={() => setPdfModalOpen(false)}
        onConfirm={handlePdfExport}
      />
    </nav>
  );
}
