import { describe, it, expect } from "vitest";
import {
  isMarkdownFilename,
  isHtmlFilename,
  stripKnownExtension,
  sanitizeDownloadFilename,
  ensureExtension,
  replaceExtension,
  countDocumentStats,
} from "./document";

describe("document helpers", () => {
  describe("isMarkdownFilename", () => {
    it("should return true for markdown extensions", () => {
      expect(isMarkdownFilename("test.md")).toBe(true);
      expect(isMarkdownFilename("TEST.MARKDOWN")).toBe(true);
      expect(isMarkdownFilename("notes.txt")).toBe(true);
    });

    it("should return false for non-markdown extensions", () => {
      expect(isMarkdownFilename("image.png")).toBe(false);
      expect(isMarkdownFilename("index.html")).toBe(false);
    });
  });

  describe("isHtmlFilename", () => {
    it("should return true for HTML extensions", () => {
      expect(isHtmlFilename("index.html")).toBe(true);
      expect(isHtmlFilename("page.htm")).toBe(true);
    });

    it("should return false for non-HTML extensions", () => {
      expect(isHtmlFilename("test.md")).toBe(false);
    });
  });

  describe("stripKnownExtension", () => {
    it("should strip known extensions", () => {
      expect(stripKnownExtension("document.md")).toBe("document");
      expect(stripKnownExtension("page.html")).toBe("page");
      expect(stripKnownExtension("data.json")).toBe("data");
    });

    it("should not strip unknown extensions", () => {
      expect(stripKnownExtension("archive.zip")).toBe("archive.zip");
    });
  });

  describe("sanitizeDownloadFilename", () => {
    it("should replace invalid filename characters with underscores", () => {
      expect(sanitizeDownloadFilename("hello/world?.md")).toBe("hello_world_.md");
      expect(sanitizeDownloadFilename("file space.txt")).toBe("file_space.txt");
    });
  });

  describe("ensureExtension", () => {
    it("should append extension if missing", () => {
      expect(ensureExtension("test", "md")).toBe("test.md");
      expect(ensureExtension("test", ".md")).toBe("test.md");
    });

    it("should not duplicate extension if already present", () => {
      expect(ensureExtension("test.md", "md")).toBe("test.md");
      expect(ensureExtension("test.md", ".md")).toBe("test.md");
    });
  });

  describe("replaceExtension", () => {
    it("should replace known extensions", () => {
      expect(replaceExtension("doc.md", "html")).toBe("doc.html");
      expect(replaceExtension("doc.html", ".md")).toBe("doc.md");
    });
  });

  describe("countDocumentStats", () => {
    it("should correctly count words and characters", () => {
      const stats = countDocumentStats("Hello world! This is a test.");
      expect(stats.wordCount).toBe(6);
      expect(stats.characterCount).toBe(28);
    });

    it("should handle empty content", () => {
      const stats = countDocumentStats("");
      expect(stats.wordCount).toBe(0);
      expect(stats.characterCount).toBe(0);
    });
  });
});
