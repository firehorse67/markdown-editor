export type DiffType = "context" | "add" | "remove";

export interface DiffLine {
  type: DiffType;
  text: string;
}

/**
 * Computes a line-level diff between two strings using a longest-common-
 * subsequence walk. Returns the lines in order, each tagged as unchanged
 * (`context`), added in `newText` (`add`), or removed from `oldText`
 * (`remove`). Intended for modest document bodies (version-history sizes);
 * it uses O(n·m) memory, so it is not meant for very large inputs.
 */
export function diffLines(oldText: string, newText: string): DiffLine[] {
  const a = oldText.split("\n");
  const b = newText.split("\n");
  const n = a.length;
  const m = b.length;

  // dp[i][j] = length of the LCS of a[i:] and b[j:].
  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(m + 1).fill(0)
  );
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] =
        a[i] === b[j]
          ? dp[i + 1][j + 1] + 1
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const result: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      result.push({ type: "context", text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      result.push({ type: "remove", text: a[i] });
      i++;
    } else {
      result.push({ type: "add", text: b[j] });
      j++;
    }
  }
  while (i < n) {
    result.push({ type: "remove", text: a[i] });
    i++;
  }
  while (j < m) {
    result.push({ type: "add", text: b[j] });
    j++;
  }
  return result;
}

export interface DiffStats {
  added: number;
  removed: number;
}

export function summarizeDiff(lines: DiffLine[]): DiffStats {
  return lines.reduce<DiffStats>(
    (stats, line) => {
      if (line.type === "add") stats.added++;
      else if (line.type === "remove") stats.removed++;
      return stats;
    },
    { added: 0, removed: 0 }
  );
}
