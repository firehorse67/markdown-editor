export async function sanitizeMarkdownHtml(
  html: string,
  { linksInNewTab = false }: { linksInNewTab?: boolean } = {}
): Promise<string> {
  const DOMPurify = (await import("dompurify")).default;

  DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    if (node.tagName !== "A") return;
    if (linksInNewTab && /^https?:/i.test(node.getAttribute("href") ?? "")) {
      node.setAttribute("target", "_blank");
    }
    if (node.getAttribute("target")) {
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
