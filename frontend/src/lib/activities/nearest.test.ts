import { describe, expect, it } from "vitest";
import { type FruitName, fruits, teachingFruits, testFruits } from "./fruits";
import { distance, type Example, nearest } from "./nearest";

function example(name: FruitName, label: boolean = fruits[name].isApple): Example<FruitName> {
  return { id: name, features: fruits[name].features, label };
}

describe("nearest", () => {
  it("knows nothing before it has been taught", () => {
    expect(nearest([], [0, 0])).toBeNull();
  });

  it("returns the most similar example", () => {
    const far = { id: "far", features: [1, 1], label: false };
    const close = { id: "close", features: [0.1, 0], label: true };
    expect(nearest([far, close], [0, 0])).toBe(close);
  });

  it("refuses to compare things described by a different number of features", () => {
    expect(() => distance([1], [1, 2])).toThrow();
  });
});

describe("spotting apples", () => {
  it("makes one honest mistake and learns from the correction", () => {
    const examples = teachingFruits.map((name) => example(name));
    const results = testFruits.map((name) => {
      const guess = nearest(examples, fruits[name].features)?.label;
      examples.push(example(name));
      return [name, guess === fruits[name].isApple];
    });
    expect(results).toEqual([
      ["pink-apple", true],
      ["lemon", true],
      ["tomato", false],
      ["cherry-tomato", true],
    ]);
  });

  it("learns the wrong thing from wrong examples", () => {
    const taughtWrongly = teachingFruits.map((name) => example(name, !fruits[name].isApple));
    expect(nearest(taughtWrongly, fruits["pink-apple"].features)?.label).toBe(false);
  });
});
