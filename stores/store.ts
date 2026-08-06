import { create } from "zustand";
import type * as Monaco from "monaco-editor";
import { Document, UserSettings, DEFAULT_SETTINGS, DEFAULT_DOCUMENT_BODY } from "@/lib/types";
import { DEFAULT_DOCUMENT_TITLE } from "@/lib/document";
import { generateId } from "@/lib/utils";
import { saveDocumentVersion, deleteDocumentHistory } from "@/lib/history";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface AppState {
  // Documents
  documents: Document[];
  currentDocument: Document | null;
  editorInstance: Monaco.editor.IStandaloneCodeEditor | null;

  // Settings
  settings: UserSettings;

  // UI State
  sidebarOpen: boolean;
  settingsOpen: boolean;
  shortcutsOpen: boolean;
  previewVisible: boolean;
  zenMode: boolean;
  isDirty: boolean;
  editorScrollPercent: number;
  editorTopLine: number;
  deferredPrompt: BeforeInstallPromptEvent | null;
  setDeferredPrompt: (prompt: BeforeInstallPromptEvent | null) => void;
  lastVersionSaveTime: Record<string, number>;

  // Document Actions
  createDocument: () => void;
  createImportedDocument: (title: string, body: string) => void;
  selectDocument: (id: string) => void;
  deleteDocument: (id: string) => void;
  reorderDocuments: (sourceId: string, targetId: string) => void;
  updateDocumentBody: (body: string) => void;
  updateDocumentTitle: (title: string) => void;
  setEditorInstance: (editor: Monaco.editor.IStandaloneCodeEditor | null) => void;
  insertMarkdownAtCursor: (markdown: string) => void;

  // Settings Actions
  updateSettings: (settings: Partial<UserSettings>) => void;

  // UI Actions
  toggleSidebar: () => void;
  toggleSettings: () => void;
  toggleShortcuts: () => void;
  togglePreview: () => void;
  setZenMode: (enabled: boolean) => void;
  setEditorScrollPercent: (percent: number) => void;
  setEditorTopLine: (line: number) => void;

  // Persistence
  hydrate: () => void;
  persist: () => void;
}

const createDefaultDocument = (): Document => ({
  id: generateId(),
  title: DEFAULT_DOCUMENT_TITLE,
  body: DEFAULT_DOCUMENT_BODY,
  createdAt: new Date().toISOString(),
});

export const useStore = create<AppState>((set, get) => ({
  // Initial State
  documents: [],
  currentDocument: null,
  editorInstance: null,
  settings: DEFAULT_SETTINGS,
  sidebarOpen: false,
  settingsOpen: false,
  shortcutsOpen: false,
  previewVisible: true,
  zenMode: false,
  isDirty: false,
  editorScrollPercent: 0,
  editorTopLine: 1,
  deferredPrompt: null,
  setDeferredPrompt: (prompt) => set({ deferredPrompt: prompt }),
  lastVersionSaveTime: {},

  // Document Actions
  createDocument: () => {
    const newDoc = createDefaultDocument();
    set((state) => ({
      documents: [...state.documents, newDoc],
      currentDocument: newDoc,
    }));
    get().persist();
  },

  createImportedDocument: (title: string, body: string) => {
    const newDoc = {
      ...createDefaultDocument(),
      title,
      body,
    };

    set((state) => ({
      documents: [...state.documents, newDoc],
      currentDocument: newDoc,
    }));
    get().persist();
  },

  selectDocument: (id: string) => {
    const doc = get().documents.find((d) => d.id === id);
    if (doc) {
      set({ currentDocument: doc });
      get().persist();

      // Throttling: Initialize lastVersionSaveTime with current timestamp to avoid saving immediately on load/switch
      const lastSave = get().lastVersionSaveTime[id];
      if (!lastSave) {
        set((state) => ({
          lastVersionSaveTime: { ...state.lastVersionSaveTime, [id]: Date.now() },
        }));
      }
    }
  },

  deleteDocument: (id: string) => {
    const { documents, currentDocument } = get();
    const filtered = documents.filter((d) => d.id !== id);

    let newCurrent = currentDocument;
    if (currentDocument?.id === id) {
      newCurrent = filtered[0] || null;
    }

    // Clean up history
    deleteDocumentHistory(id);

    set({ documents: filtered, currentDocument: newCurrent });
    get().persist();
  },

  reorderDocuments: (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    const docs = [...get().documents];
    const from = docs.findIndex((d) => d.id === sourceId);
    const to = docs.findIndex((d) => d.id === targetId);
    if (from === -1 || to === -1) return;

    const [moved] = docs.splice(from, 1);
    docs.splice(to, 0, moved);

    set({ documents: docs });
    get().persist();
  },

  updateDocumentBody: (body: string) => {
    const { currentDocument, documents } = get();
    if (!currentDocument) return;

    const updated = { ...currentDocument, body };
    const updatedDocs = documents.map((d) =>
      d.id === currentDocument.id ? updated : d
    );

    set({ currentDocument: updated, documents: updatedDocs, isDirty: true });

    // Auto-create history version every 5 minutes (300,000 ms)
    const now = Date.now();
    const lastSave = get().lastVersionSaveTime[currentDocument.id] || 0;
    if (now - lastSave > 300000) {
      saveDocumentVersion(currentDocument.id, body, "Auto-save");
      set((state) => ({
        lastVersionSaveTime: { ...state.lastVersionSaveTime, [currentDocument.id]: now },
      }));
    }
  },

  updateDocumentTitle: (title: string) => {
    const { currentDocument, documents } = get();
    if (!currentDocument) return;

    const updated = { ...currentDocument, title };
    const updatedDocs = documents.map((d) =>
      d.id === currentDocument.id ? updated : d
    );

    set({ currentDocument: updated, documents: updatedDocs });
    get().persist();
  },

  setEditorInstance: (editor) => set({ editorInstance: editor }),

  insertMarkdownAtCursor: (markdown: string) => {
    const { editorInstance, currentDocument, documents } = get();

    if (editorInstance) {
      const selection = editorInstance.getSelection();
      if (selection) {
        editorInstance.executeEdits("markdown-inline-insert", [
          {
            range: selection,
            text: markdown,
            forceMoveMarkers: true,
          },
        ]);
        editorInstance.focus();
        return;
      }
    }

    if (!currentDocument) return;

    const updated = { ...currentDocument, body: `${currentDocument.body}${markdown}` };
    const updatedDocs = documents.map((doc) =>
      doc.id === currentDocument.id ? updated : doc
    );

    set({ currentDocument: updated, documents: updatedDocs });
    get().persist();
  },

  // Settings Actions
  updateSettings: (newSettings: Partial<UserSettings>) => {
    set((state) => ({
      settings: { ...state.settings, ...newSettings },
    }));
    get().persist();
  },

  // UI Actions
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  toggleSettings: () => set((state) => ({ settingsOpen: !state.settingsOpen })),
  toggleShortcuts: () => set((state) => ({ shortcutsOpen: !state.shortcutsOpen })),
  togglePreview: () => set((state) => ({ previewVisible: !state.previewVisible })),
  setZenMode: (enabled) => set({ zenMode: enabled }),
  setEditorScrollPercent: (percent) => set({ editorScrollPercent: percent }),
  setEditorTopLine: (line) => set({ editorTopLine: line }),

  // Persistence
  hydrate: () => {
    if (typeof window === "undefined") return;

    const filesJson = localStorage.getItem("files");
    const currentJson = localStorage.getItem("currentDocument");
    const settingsJson = localStorage.getItem("profileV3");
    const isFirstVisit = !filesJson;

    let documents: Document[] = [];
    try {
      documents = filesJson ? JSON.parse(filesJson) : [];
      if (!Array.isArray(documents)) documents = [];
    } catch (e) {
      console.error("Failed to parse stored documents, resetting:", e);
    }

    let currentDocument: Document | null = null;
    try {
      currentDocument = currentJson ? JSON.parse(currentJson) : null;
    } catch (e) {
      console.error("Failed to parse stored current document, resetting:", e);
    }

    let settings: UserSettings = DEFAULT_SETTINGS;
    try {
      settings = settingsJson
        ? { ...DEFAULT_SETTINGS, ...JSON.parse(settingsJson) }
        : DEFAULT_SETTINGS;
    } catch (e) {
      console.error("Failed to parse stored settings, resetting:", e);
    }

    // Ensure at least one document exists
    if (documents.length === 0) {
      const defaultDoc = createDefaultDocument();
      documents = [defaultDoc];
      currentDocument = defaultDoc;
    }

    // Migrate old Dillinger/Markdown title/content to Gorey Markdown
    documents = documents.map((doc) => {
      let modified = false;
      let body = doc.body;
      let title = doc.title;
      if (body.includes("# Welcome to Dillinger")) {
        body = body.replaceAll("# Welcome to Dillinger", "# Welcome to Gorey Markdown");
        modified = true;
      }
      if (body.includes("# Welcome to Markdown")) {
        body = body.replaceAll("# Welcome to Markdown", "# Welcome to Gorey Markdown");
        modified = true;
      }
      if (title === "Untitled Document.md" && (body.includes("# Welcome to Dillinger") || body.includes("# Welcome to Gorey Markdown"))) {
        title = "Welcome.md";
        modified = true;
      }
      return modified ? { ...doc, body, title } : doc;
    });

    if (currentDocument) {
      let modified = false;
      let body = currentDocument.body;
      let title = currentDocument.title;
      if (body.includes("# Welcome to Dillinger")) {
        body = body.replaceAll("# Welcome to Dillinger", "# Welcome to Gorey Markdown");
        modified = true;
      }
      if (body.includes("# Welcome to Markdown")) {
        body = body.replaceAll("# Welcome to Markdown", "# Welcome to Gorey Markdown");
        modified = true;
      }
      if (title === "Untitled Document.md" && (body.includes("# Welcome to Dillinger") || body.includes("# Welcome to Gorey Markdown"))) {
        title = "Welcome.md";
        modified = true;
      }
      if (modified) {
        currentDocument = { ...currentDocument, body, title };
      }
    }

    // Ensure currentDocument is valid
    if (!currentDocument || !documents.find((d) => d.id === currentDocument!.id)) {
      currentDocument = documents[0];
    }

    set({ documents, currentDocument, settings, isDirty: false, sidebarOpen: isFirstVisit });

    // Save migrated versions if any migration occurred
    const hasOldDillinger = filesJson && (filesJson.includes("# Welcome to Dillinger") || filesJson.includes("# Welcome to Markdown"));
    if (hasOldDillinger) {
      get().persist();
    }
  },

  persist: () => {
    if (typeof window === "undefined") return;

    const { documents, currentDocument, settings } = get();

    try {
      localStorage.setItem("files", JSON.stringify(documents));
      localStorage.setItem("currentDocument", JSON.stringify(currentDocument));
      localStorage.setItem("profileV3", JSON.stringify(settings));
      set({ isDirty: false });
    } catch (e) {
      console.error("Failed to persist state:", e);
    }
  },
}));
