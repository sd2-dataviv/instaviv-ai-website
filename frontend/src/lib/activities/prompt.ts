/** The four things that make a request clear, in the order in which they are written. */
export interface PromptParts {
  readonly request: string | null;
  readonly detail: string | null;
  readonly tone: string | null;
  readonly form: string | null;
}

export type PromptPart = keyof PromptParts;

export const promptParts = [
  "request",
  "detail",
  "tone",
  "form",
] as const satisfies readonly PromptPart[];

/** The chosen sentences in reading order. */
export function promptSentences(parts: PromptParts): { part: PromptPart; text: string }[] {
  return promptParts.flatMap((part) => {
    const text = parts[part];
    return text ? [{ part, text }] : [];
  });
}

export function promptText(parts: PromptParts): string {
  return promptSentences(parts)
    .map(({ text }) => text)
    .join(" ");
}
