import { describe, it, expect } from "vitest";
import { diffLines, summarizeDiff } from "./diff";

describe("diffLines", () => {
  it("marks all lines as context when texts are identical", () => {
    const text = "one\ntwo\nthree";
    const diff = diffLines(text, text);
    expect(diff.every((l) => l.type === "context")).toBe(true);
    expect(diff.map((l) => l.text)).toEqual(["one", "two", "three"]);
  });

  it("detects an added line", () => {
    const diff = diffLines("one\ntwo", "one\ntwo\nthree");
    expect(diff).toEqual([
      { type: "context", text: "one" },
      { type: "context", text: "two" },
      { type: "add", text: "three" },
    ]);
  });

  it("detects a removed line", () => {
    const diff = diffLines("one\ntwo\nthree", "one\nthree");
    expect(diff).toEqual([
      { type: "context", text: "one" },
      { type: "remove", text: "two" },
      { type: "context", text: "three" },
    ]);
  });

  it("detects a changed line as a remove followed by an add", () => {
    const diff = diffLines("hello world", "hello there");
    expect(diff).toEqual([
      { type: "remove", text: "hello world" },
      { type: "add", text: "hello there" },
    ]);
  });

  it("handles an empty original", () => {
    const diff = diffLines("", "a\nb");
    expect(diff).toEqual([
      { type: "remove", text: "" },
      { type: "add", text: "a" },
      { type: "add", text: "b" },
    ]);
  });

  it("summarizes added and removed counts", () => {
    const diff = diffLines("one\ntwo\nthree", "one\ntwo-changed\nthree\nfour");
    const stats = summarizeDiff(diff);
    expect(stats).toEqual({ added: 2, removed: 1 });
  });
});
