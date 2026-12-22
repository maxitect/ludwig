import { describe, expect, it } from "vitest";
import { TERM_PAGES } from "./search-terms";
import { puzzleSnippet, typeSnippet } from "./site";

const puzzles = [
  ["reverse-chess/passing-pawn", "Passing Pawn", "Reverse Chess", "A Reverse Chess puzzle"],
  ["reverse-chess/underpromotion", "Underpromotion", "Reverse Chess", "A Reverse Chess puzzle"],
] as const;

const types = [
  ["book-cipher", "Book Cipher"],
  ["knights-knaves", "Knights and Knaves"],
] as const;

describe("pages named after a common term", () => {
  it("is exactly the pages tested here", () => {
    expect(Object.keys(TERM_PAGES)).toEqual([...puzzles, ...types].map(([page]) => page));
  });

  it.each(puzzles)("leads %s with what it is, the term second", (page, title, typeName, what) => {
    const snippet = puzzleSnippet(title, typeName, "About.", true);
    expect(snippet.title).toBe(`${what} to solve online: ${title}`);
    expect(snippet.description).toMatch(
      new RegExp(`^${what} to solve free online, called ${title}\\. About\\. `),
    );
    expect(TERM_PAGES[page].meaning).toMatch(/^In chess, [^.]+\.$/);
  });

  it.each(types)("leads the %s page with what it is, the term second", (_page, typeName) => {
    const snippet = typeSnippet(typeName, "About.", true);
    expect(snippet.title).toBe(`Puzzles to solve online: ${typeName}`);
    expect(snippet.description).toMatch(
      new RegExp(`^Puzzles to solve free online: ${typeName}\\. About\\. `),
    );
  });
});
