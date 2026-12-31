/** What the computer "sees" of each fruit: red, green, yellow, roundness and size, from 0 to 1. */
export const fruits = {
  "red-apple": { features: [0.9, 0.1, 0.1, 0.9, 0.5], isApple: true },
  banana: { features: [0.1, 0.1, 1, 0.1, 0.5], isApple: false },
  "green-apple": { features: [0.2, 0.8, 0.3, 0.9, 0.5], isApple: true },
  orange: { features: [0.6, 0.1, 0.7, 1, 0.5], isApple: false },
  strawberry: { features: [1, 0.1, 0, 0.4, 0.2], isApple: false },
  pear: { features: [0.1, 0.7, 0.5, 0.5, 0.55], isApple: false },
  "pink-apple": { features: [0.7, 0.3, 0.2, 0.9, 0.5], isApple: true },
  lemon: { features: [0.1, 0.2, 0.95, 0.6, 0.35], isApple: false },
  tomato: { features: [0.95, 0.1, 0.1, 0.92, 0.45], isApple: false },
  "cherry-tomato": { features: [1, 0.1, 0.1, 1, 0.15], isApple: false },
} as const satisfies Record<string, { features: readonly number[]; isApple: boolean }>;

export type FruitName = keyof typeof fruits;

/** Shown while the visitor teaches. */
export const teachingFruits: readonly FruitName[] = [
  "red-apple",
  "banana",
  "green-apple",
  "orange",
  "strawberry",
  "pear",
];

/**
 * Shown while the computer guesses. The tomato looks like a red apple, so a well-taught computer
 * gets it wrong, learns from the correction and gets the cherry tomato right.
 */
export const testFruits: readonly FruitName[] = ["pink-apple", "lemon", "tomato", "cherry-tomato"];
