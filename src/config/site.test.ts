import { describe, expect, it } from "vitest";
import { fanSiteDescription, puzzleSnippet, typeSnippet } from "./site";

const firstSentence = (text: string) => text.split(/(?<=\.) /)[0];

describe("puzzleSnippet", () => {
  it("reads as a puzzle to play for a type that does not start with The", () => {
    const { title, description } = puzzleSnippet("Pawn Storm", "Reverse Chess", "Work backwards.");
    expect(title).toBe("Pawn Storm: play a Reverse Chess puzzle online");
    expect(description).toBe(
      fanSiteDescription("Play Pawn Storm, a Reverse Chess puzzle, free online. Work backwards."),
    );
  });

  it("uses an for a vowel and a lower case the for a type that starts with The", () => {
    expect(puzzleSnippet("Daily", "Anagram", "x.").description).toContain("an Anagram puzzle");
    const rota = puzzleSnippet("Cold Open", "The Rota", "x.");
    expect(rota.title).toBe("Cold Open: play the Rota puzzle online");
    expect(rota.description).toContain("Play Cold Open, the Rota puzzle, free online.");
  });

  it("does not repeat puzzle when the type name ends in it", () => {
    const { title, description } = puzzleSnippet("Cold Open", "The Gear Puzzle", "Turn the crank.");
    expect(title).toBe("Cold Open: play the Gear Puzzle online");
    expect(description).toContain("Play Cold Open, the Gear Puzzle, free online.");
  });

  it("reads for a daily puzzle, and its first sentence stands alone", () => {
    const { title, description } = puzzleSnippet("Daily Sudoku, 18 December", "Sudoku", "Fill the grid.");
    expect(title).toBe("Daily Sudoku, 18 December: play a Sudoku puzzle online");
    const lead = firstSentence(description);
    expect(lead).toBe("Play Daily Sudoku, 18 December, a Sudoku puzzle, free online.");
    expect(lead).toMatch(/^Play .*puzzle.*online\.$/);
  });
});

describe("typeSnippet", () => {
  it("says the page holds puzzles to play, with and without The", () => {
    expect(typeSnippet("Sudoku", "Fill the grid.").description).toBe(
      fanSiteDescription("Play Sudoku puzzles free online. Fill the grid."),
    );
    expect(typeSnippet("The Rota", "x.").description).toContain("Play the Rota puzzles free online.");
    expect(typeSnippet("The Gear Puzzle", "x.").title).toBe("The Gear Puzzle: puzzles to play online");
    expect(firstSentence(typeSnippet("The Gear Puzzle", "x.").description)).toBe(
      "Play the Gear Puzzle free online.",
    );
  });
});
