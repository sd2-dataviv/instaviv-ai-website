/**
 * Nearest-neighbor classifier: a new thing gets the label of the example it resembles most.
 * This is a real, if small, machine-learning method. It knows nothing except the examples.
 */
export interface Example<Id extends string = string> {
  readonly id: Id;
  readonly features: readonly number[];
  readonly label: boolean;
}

export function distance(a: readonly number[], b: readonly number[]): number {
  if (a.length !== b.length) throw new Error("Both need the same number of features");
  return Math.sqrt(a.reduce((sum, value, index) => sum + (value - (b[index] ?? 0)) ** 2, 0));
}

/** The most similar example, or null when nothing has been taught yet. The first one wins a tie. */
export function nearest<Id extends string>(
  examples: readonly Example<Id>[],
  features: readonly number[],
): Example<Id> | null {
  let best: Example<Id> | null = null;
  let bestDistance = Infinity;
  for (const example of examples) {
    const current = distance(example.features, features);
    if (current < bestDistance) {
      best = example;
      bestDistance = current;
    }
  }
  return best;
}
