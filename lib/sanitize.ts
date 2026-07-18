export async function sanitizeMarkdownHtml(html: string): Promise<string> {
  const DOMPurify = (await import("dompurify")).default;

  DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    if (node.tagName === "A" && node.getAttribute("target")) {
      node.setAttribute("rel", "noopener noreferrer");
    }
  });

  const clean = DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true, mathMl: true, svg: true },
    ADD_ATTR: ["target", "class", "data-line-start", "data-line-end"],
    FORBID_TAGS: ["script", "style"],
  });

  DOMPurify.removeHook("afterSanitizeAttributes");
  return clean;
}
