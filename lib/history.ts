import { DocumentVersion } from "./types";

const HISTORY_KEY = "document_history";
const MAX_VERSIONS_PER_DOC = 20;

export function getDocumentHistory(documentId: string): DocumentVersion[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const allVersions: DocumentVersion[] = JSON.parse(raw);
    return allVersions
      .filter((v) => v.documentId === documentId)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  } catch (e) {
    console.error("Failed to read document history:", e);
    return [];
  }
}

export function saveDocumentVersion(
  documentId: string,
  body: string,
  label: string = "Auto-save"
): DocumentVersion | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const allVersions: DocumentVersion[] = raw ? JSON.parse(raw) : [];

    // Check if the body matches the most recent version to avoid duplicates
    const docVersions = allVersions
      .filter((v) => v.documentId === documentId)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    if (docVersions.length > 0 && docVersions[0].body === body) {
      return null; // no change, skip saving duplicate
    }

    const newVersion: DocumentVersion = {
      id: Math.random().toString(36).substring(2, 9),
      documentId,
      body,
      timestamp: new Date().toISOString(),
      label,
    };

    allVersions.push(newVersion);

    // Enforce max limit per document
    const finalVersions: DocumentVersion[] = [];
    const counts: Record<string, number> = {};
    // Sort all by timestamp descending to process newest first
    allVersions.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    for (const v of allVersions) {
      counts[v.documentId] = (counts[v.documentId] || 0) + 1;
      if (counts[v.documentId] <= MAX_VERSIONS_PER_DOC) {
        finalVersions.push(v);
      }
    }

    localStorage.setItem(HISTORY_KEY, JSON.stringify(finalVersions));
    return newVersion;
  } catch (e) {
    console.error("Failed to save document version:", e);
    return null;
  }
}

export function deleteDocumentHistory(documentId: string) {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return;
    const allVersions: DocumentVersion[] = JSON.parse(raw);
    const filtered = allVersions.filter((v) => v.documentId !== documentId);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(filtered));
  } catch (e) {
    console.error("Failed to delete document history:", e);
  }
}
