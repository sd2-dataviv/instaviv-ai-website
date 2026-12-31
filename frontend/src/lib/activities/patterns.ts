export const shapeNames = ["star", "moon", "rocket", "planet"] as const;
export type ShapeName = (typeof shapeNames)[number];

export interface Puzzle {
  readonly row: readonly ShapeName[];
  readonly answer: ShapeName;
  readonly options: readonly ShapeName[];
}

/** Repeats a pattern for `shown` places. The answer is whatever stands in the next place. */
export function makePuzzle(
  pattern: readonly [ShapeName, ...ShapeName[]],
  shown: number,
  options: readonly ShapeName[],
): Puzzle {
  const at = (index: number) => pattern[index % pattern.length] ?? pattern[0];
  return {
    row: Array.from({ length: shown }, (_, index) => at(index)),
    answer: at(shown),
    options,
  };
}

/** From easy to a little tricky. */
export const puzzles: readonly Puzzle[] = [
  makePuzzle(["star", "moon"], 5, ["rocket", "moon", "star"]),
  makePuzzle(["rocket", "rocket", "planet"], 5, ["planet", "rocket", "star"]),
  makePuzzle(["star", "moon", "planet"], 7, ["star", "planet", "moon"]),
  makePuzzle(["moon", "star", "star", "rocket"], 6, ["rocket", "star", "moon"]),
];
