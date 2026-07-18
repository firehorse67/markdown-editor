"use client";

import { useEffect, useRef } from "react";
import { useStore } from "@/stores/store";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const hasHydrated = useRef(false);

  useEffect(() => {
    if (!hasHydrated.current) {
      useStore.getState().hydrate();
      hasHydrated.current = true;
    }

    // Register service worker for PWA support
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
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
    }
  }, []);

  return <>{children}</>;
}
