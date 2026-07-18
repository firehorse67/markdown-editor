"use client";

import { useEffect, useRef } from "react";
import { useStore, BeforeInstallPromptEvent } from "@/stores/store";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const hasHydrated = useRef(false);

  useEffect(() => {
    if (!hasHydrated.current) {
      useStore.getState().hydrate();
      hasHydrated.current = true;
    }

    // Register service worker for PWA support (production only — registering
    // in dev caches Turbopack chunks and serves stale code across edits)
    if (
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      process.env.NODE_ENV === "production"
    ) {
      const registerSW = () => {
        navigator.serviceWorker
          .register("/sw.js")
          .catch((error) => {
            console.error("Service Worker registration failed:", error);
          });
      };

      if (document.readyState === "complete") {
        registerSW();
      } else {
        window.addEventListener("load", registerSW);
      }
    } else if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      // Clean up any service worker registered by a previous dev session
      // before this production-only guard existed.
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        registrations.forEach((registration) => registration.unregister());
      });
    }

    // Listen for the PWA beforeinstallprompt event
    if (typeof window !== "undefined") {
      const handleBeforeInstallPrompt = (e: Event) => {
        e.preventDefault();
        useStore.getState().setDeferredPrompt(e as BeforeInstallPromptEvent);
      };
      window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt as EventListener);

      return () => {
        window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt as EventListener);
      };
    }
  }, []);

  return <>{children}</>;
}
