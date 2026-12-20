import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

type Listener = (event: object) => void;

/** Runs the real public/analytics.js as if the app were served from `hostname`. */
function loadAnalytics(hostname: string) {
  const listeners = new Map<string, Listener>();
  const scope = {
    addEventListener: (type: string, listener: Listener, capture: boolean) => {
      // Capturing on window runs before any listener Analytics can add.
      if (capture) listeners.set(type, listener);
    },
  };
  const document = { createElement: () => ({}), head: { appendChild: vi.fn() } };
  const source = readFileSync("public/analytics.js", "utf8");
  new Function("window", "document", "location", source)(scope, document, { hostname });
  return { listeners, loadsTag: document.head.appendChild.mock.calls.length > 0 };
}

function isStopped(listener: Listener | undefined, insidePreview: boolean): boolean {
  const stopPropagation = vi.fn();
  const closest = (selector: string) => (insidePreview && selector === "#preview" ? {} : null);
  listener?.({ target: { closest }, stopPropagation });
  return stopPropagation.mock.calls.length > 0;
}

describe("analytics.js", () => {
  it("hides clicks and forms in the document preview from Analytics", () => {
    const { listeners, loadsTag } = loadAnalytics("markdown.goreyapps.com");
    expect(loadsTag).toBe(true);
    for (const type of ["click", "auxclick", "submit", "change", "focusin"]) {
      expect(isStopped(listeners.get(type), true), type).toBe(true);
      expect(isStopped(listeners.get(type), false), type).toBe(false);
    }
  });

  it("does nothing on other copies", () => {
    const { listeners, loadsTag } = loadAnalytics("localhost");
    expect(loadsTag).toBe(false);
    expect(listeners.size).toBe(0);
  });
});
