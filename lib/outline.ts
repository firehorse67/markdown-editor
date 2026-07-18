export interface OutlineItem {
  id: string;
  level: number;
  text: string;
  line: number;
}

export function generateOutline(markdown: string): OutlineItem[] {
  if (!markdown) return [];
  const lines = markdown.split("\n");
  const outline: OutlineItem[] = [];
  
  const makeSafe = (content: string) =>
    content.replace(/[^\w\s]/g, "").trim().split(/\s+/).join("_");

  for (let i = 0; i < lines.length; i++) {
    const lineText = lines[i];
    const match = lineText.match(/^(#{1,6})\s+(.+)$/);
    if (match) {
      const level = match[1].length;
      const text = match[2].trim();
      const id = `${makeSafe(text)}_${i}`;
      outline.push({ id, level, text, line: i });
    }
  }
  return outline;
}
