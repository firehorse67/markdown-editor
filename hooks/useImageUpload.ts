"use client";

import { useState, useCallback } from "react";
import { useToast } from "@/components/ui/Toast";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp", "image/svg+xml"];

interface UploadResult {
  url: string;
  markdown: string;
  filename: string;
  size: number;
  type: string;
}

export function useImageUpload() {
  const { notify } = useToast();
  const [isUploading, setIsUploading] = useState(false);

  const upload = useCallback(
    async (file: File): Promise<UploadResult | null> => {
      if (!ALLOWED_TYPES.includes(file.type)) {
        notify("Invalid file type. Supported: JPEG, PNG, GIF, WebP, SVG");
        return null;
      }

      if (file.size > MAX_FILE_SIZE) {
        notify("File too large. Maximum size is 5MB");
        return null;
      }

      setIsUploading(true);
      try {
        const arrayBuffer = await file.arrayBuffer();
        const bytes = new Uint8Array(arrayBuffer);
        let binary = "";
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        const base64 = window.btoa(binary);
        const dataUrl = `data:${file.type};base64,${base64}`;
        const altText = file.name.replace(/\.[^/.]+$/, "");
        const markdown = `![${altText}](${dataUrl})`;

        notify(`Inserted "${file.name}"`);
        return { url: dataUrl, markdown, filename: file.name, size: file.size, type: file.type };
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to process image";
        notify(message);
        return null;
      } finally {
        setIsUploading(false);
      }
    },
    [notify]
  );

  const uploadFromClipboard = useCallback(
    async (items: DataTransferItemList): Promise<UploadResult | null> => {
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            return upload(file);
          }
        }
      }
      return null;
    },
    [upload]
  );

  return {
    upload,
    uploadFromClipboard,
    isUploading,
  };
}
