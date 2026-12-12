"use client";

import { useReducer, useCallback } from "react";
import { useStore } from "@/stores/store";
import { useToast } from "@/components/ui/Toast";
import { DocumentList } from "./DocumentList";
import { DeleteConfirmModal } from "@/components/modals/DeleteConfirmModal";
import {
  Plus,
  Save,
  Trash2,
  ChevronRight,
  FileText,
  List,
  History,
} from "lucide-react";
import { OutlineList } from "./OutlineList";
import { VersionHistoryModal } from "@/components/modals/VersionHistoryModal";
import { saveDocumentVersion } from "@/lib/history";

interface SidebarUIState {
  documentsOpen: boolean;
  outlineOpen: boolean;
  deleteModalOpen: boolean;
  historyModalOpen: boolean;
}

type SidebarAction =
  | { type: "toggleDocuments" }
  | { type: "toggleOutline" }
  | { type: "openDeleteModal" }
  | { type: "closeDeleteModal" }
  | { type: "openHistoryModal" }
  | { type: "closeHistoryModal" };

const initialUIState: SidebarUIState = {
  documentsOpen: true,
  outlineOpen: true,
  deleteModalOpen: false,
  historyModalOpen: false,
};

function uiReducer(state: SidebarUIState, action: SidebarAction): SidebarUIState {
  switch (action.type) {
    case "toggleDocuments":
      return { ...state, documentsOpen: !state.documentsOpen };
    case "toggleOutline":
      return { ...state, outlineOpen: !state.outlineOpen };
    case "openDeleteModal":
      return { ...state, deleteModalOpen: true };
    case "closeDeleteModal":
      return { ...state, deleteModalOpen: false };
    case "openHistoryModal":
      return { ...state, historyModalOpen: true };
    case "closeHistoryModal":
      return { ...state, historyModalOpen: false };
  }
}

export function Sidebar() {
  const sidebarOpen = useStore((state) => state.sidebarOpen);
  const documents = useStore((state) => state.documents);
  const currentDocument = useStore((state) => state.currentDocument);
  const createDocument = useStore((state) => state.createDocument);
  const deleteDocument = useStore((state) => state.deleteDocument);
  const persist = useStore((state) => state.persist);
  const toggleSidebar = useStore((state) => state.toggleSidebar);
  const { notify } = useToast();

  const [ui, dispatch] = useReducer(uiReducer, initialUIState);

  const handleSave = useCallback(() => {
    persist();
    if (currentDocument) {
      saveDocumentVersion(currentDocument.id, currentDocument.body, "Manual Save");
    }
    notify("Documents saved & checkpoint created");
  }, [persist, currentDocument, notify]);

  const handleDeleteClick = useCallback(() => {
    if (!currentDocument) return;
    if (documents.length <= 1) {
      notify("Cannot delete the last document");
      return;
    }
    dispatch({ type: "openDeleteModal" });
  }, [currentDocument, documents.length, notify]);

  const handleDeleteConfirm = useCallback(() => {
    if (!currentDocument) return;
    deleteDocument(currentDocument.id);
    notify("Document deleted");
    dispatch({ type: "closeDeleteModal" });
  }, [currentDocument, deleteDocument, notify]);

  return (
    <>
      <div
        className={`fixed inset-0 bg-black/50 z-sidebar sm:hidden transition-opacity duration-250
                    ${sidebarOpen ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        style={{ transitionTimingFunction: "cubic-bezier(0.25, 1, 0.5, 1)" }}
        onClick={toggleSidebar}
        aria-hidden="true"
      />
      <aside
        className={`fixed sm:relative w-sidebar shrink-0 bg-bg-sidebar h-dvh flex flex-col z-sidebar
                    transition-all duration-250
                    ${sidebarOpen ? "translate-x-0" : "-translate-x-full sm:translate-x-0 sm:-ml-sidebar"}`}
        style={{ transitionTimingFunction: "cubic-bezier(0.25, 1, 0.5, 1)" }}
      >
        <div className="pt-4" />

        <nav className="flex-1 overflow-auto px-4">
          <CollapsibleSection
            label="Documents"
            panelId="documents-panel"
            icon={<FileText size={14} />}
            isOpen={ui.documentsOpen}
            onToggle={() => dispatch({ type: "toggleDocuments" })}
          >
            <DocumentList />
          </CollapsibleSection>

          <CollapsibleSection
            label="Outline"
            panelId="outline-panel"
            icon={<List size={14} />}
            isOpen={ui.outlineOpen}
            onToggle={() => dispatch({ type: "toggleOutline" })}
          >
            <OutlineList />
          </CollapsibleSection>
        </nav>

        <div className="p-4 space-y-3 border-t border-border-settings">
          <button
            onClick={createDocument}
            className="w-full bg-plum text-bg-sidebar py-2 px-4 rounded font-medium
                       hover:opacity-90 active:scale-[0.97] transition-all flex items-center justify-center gap-2
                       focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-bg-sidebar"
          >
            <Plus size={18} />
            New Document
          </button>
          <button
            onClick={handleSave}
            className="w-full bg-bg-button-save text-text-invert py-2 px-4 rounded font-medium
                       hover:opacity-90 active:scale-[0.97] transition-all flex items-center justify-center gap-2
                       focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-plum focus-visible:ring-offset-2 focus-visible:ring-offset-bg-sidebar"
          >
            <Save size={18} />
            Save Session
          </button>
          <button
            onClick={handleDeleteClick}
            disabled={documents.length <= 1}
            className={`w-full bg-red-600 text-text-invert py-2 px-4 rounded font-medium
                       flex items-center justify-center gap-2
                       focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-sidebar
                       ${documents.length <= 1 ? "opacity-60 cursor-not-allowed" : "hover:opacity-90 active:scale-[0.97] transition-all"}`}
          >
            <Trash2 size={18} />
            Delete Document
          </button>
          <button
            onClick={() => dispatch({ type: "openHistoryModal" })}
            className="w-full bg-bg-navbar border border-border-settings hover:border-text-muted text-text-muted hover:text-text-invert py-2 px-4 rounded font-medium
                       active:scale-[0.97] transition-all flex items-center justify-center gap-2
                       focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-plum focus-visible:ring-offset-2 focus-visible:ring-offset-bg-sidebar cursor-pointer"
          >
            <History size={18} className="text-plum" />
            Version History
          </button>
          <p className="pt-1 text-center text-xs text-text-muted">
            More apps:{" "}
            <a
              href="https://goreyapps.com/"
              className="text-plum hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-plum rounded"
            >
              Gorey Apps
            </a>
          </p>
        </div>
      </aside>

      <DeleteConfirmModal
        isOpen={ui.deleteModalOpen}
        onClose={() => dispatch({ type: "closeDeleteModal" })}
        onConfirm={handleDeleteConfirm}
        documentTitle={currentDocument?.title || ""}
      />

      <VersionHistoryModal
        isOpen={ui.historyModalOpen}
        onClose={() => dispatch({ type: "closeHistoryModal" })}
      />
    </>
  );
}

function CollapsibleSection({
  label,
  panelId,
  isOpen,
  onToggle,
  icon,
  children,
}: {
  label: string;
  panelId: string;
  isOpen: boolean;
  onToggle: () => void;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-3">
      <button
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={panelId}
        className="w-full flex items-center justify-between py-2 text-text-muted text-xs uppercase tracking-wider rounded
                   focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-plum"
      >
        <span className="flex items-center gap-2">
          {icon}
          {label}
        </span>
        <ChevronRight
          size={14}
          className={`transition-transform duration-200 ${isOpen ? "rotate-90" : ""}`}
          style={{ transitionTimingFunction: "cubic-bezier(0.25, 1, 0.5, 1)" }}
        />
      </button>
      <div
        id={panelId}
        className="grid transition-[grid-template-rows] duration-200"
        style={{
          gridTemplateRows: isOpen ? "1fr" : "0fr",
          transitionTimingFunction: "cubic-bezier(0.25, 1, 0.5, 1)",
        }}
      >
        <div className="overflow-hidden">
          <div className="ml-2 space-y-1 mt-1">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
