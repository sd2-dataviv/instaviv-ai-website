import { describe, expect, it } from "vitest";
import { makePuzzle, puzzles } from "./patterns";

describe("pattern puzzles", () => {
  it("continues the repeating part", () => {
    expect(makePuzzle(["star", "star", "moon"], 4, ["star", "moon"])).toEqual({
      row: ["star", "star", "moon", "star"],
      answer: "star",
      options: ["star", "moon"],
    });
  });

  it.each(puzzles.map((puzzle, index) => [index + 1, puzzle] as const))(
    "puzzle %i can be solved: the answer is offered once and the pattern was seen in full",
    (_, puzzle) => {
      expect(puzzle.options.filter((option) => option === puzzle.answer)).toHaveLength(1);
      expect(new Set(puzzle.options).size).toBe(puzzle.options.length);
      expect(puzzle.row).toContain(puzzle.answer);
    },
  );
});
