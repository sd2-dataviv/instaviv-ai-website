/** Stands for the end of a sentence. */
export const sentenceEnd = ".";

export interface Follower {
  readonly word: string;
  /** Share of all times the word before it was seen, from 0 to 1. */
  readonly share: number;
}

export type WordModel = ReadonlyMap<string, readonly Follower[]>;

/** Words in lower case and sentence ends. Works for every script, including the Hindi full stop. */
function tokenize(text: string): string[] {
  const tokens = text.toLowerCase().match(/[\p{L}\p{M}’'-]+|[.।?!]/gu) ?? [];
  return tokens.map((token) => (/^[.।?!]$/.test(token) ? sentenceEnd : token));
}

/** Most frequent first. When two are equally likely, going on is more fun than stopping. */
function byShare(a: Follower, b: Follower): number {
  return b.share - a.share || Number(a.word === sentenceEnd) - Number(b.word === sentenceEnd);
}

/** Counts which word followed which. This is all the "model" knows. */
export function trainWordModel(text: string): WordModel {
  const counts = new Map<string, Map<string, number>>();
  const tokens = tokenize(text);
  tokens.forEach((word, index) => {
    const next = tokens[index + 1];
    if (word === sentenceEnd || next === undefined) return;
    const followers = counts.get(word) ?? new Map<string, number>();
    followers.set(next, (followers.get(next) ?? 0) + 1);
    counts.set(word, followers);
  });
  return new Map(
    [...counts].map(([word, followers]) => {
      const total = [...followers.values()].reduce((sum, count) => sum + count, 0);
      const ranked = [...followers]
        .map(([next, count]) => ({ word: next, share: count / total }))
        .sort(byShare);
      return [word, ranked];
    }),
  );
}

/** The full stop as the story writes it: "." in English, "।" in Hindi. */
export function fullStop(story: string): string {
  return /[.।]/.exec(story)?.[0] ?? sentenceEnd;
}

/** The text cut into words and everything between them, so that single words can be marked. */
export function splitWords(text: string): string[] {
  return text.split(/([\p{L}\p{M}’'-]+)/u);
}
