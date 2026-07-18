import { describe, it, expect } from "vitest";
import { generateOutline } from "./outline";

describe("outline generator", () => {
  it("should extract headings and generate correct outline items", () => {
    const markdown = `
# Title One

Some text in between.

## Section A

### Subsection A.1

#### Sub-sub section
`;
    const outline = generateOutline(markdown);

    expect(outline).toHaveLength(4);
    
    expect(outline[0]).toEqual({
      id: "Title_One_1",
      level: 1,
      text: "Title One",
      line: 1,
    });
    
    expect(outline[1]).toEqual({
      id: "Section_A_5",
      level: 2,
      text: "Section A",
      line: 5,
    });
    
    expect(outline[2]).toEqual({
      id: "Subsection_A1_7",
      level: 3,
      text: "Subsection A.1",
      line: 7,
    });

    expect(outline[3]).toEqual({
      id: "Subsub_section_9",
      level: 4,
      text: "Sub-sub section",
      line: 9,
    });
  });

  it("should return empty array for empty input", () => {
    expect(generateOutline("")).toEqual([]);
  });

  it("should ignore lines that do not match heading format", () => {
    const markdown = `
#Heading Without Space
Not a heading at all
  # Heading With Spaces Before
`;
    expect(generateOutline(markdown)).toEqual([]);
  });
});
