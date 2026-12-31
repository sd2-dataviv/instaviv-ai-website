import { describe, expect, it } from "vitest";
import { promptSentences, promptText } from "./prompt";

const nothing = { request: null, detail: null, tone: null, form: null };

describe("prompt builder", () => {
  it("is empty until something is chosen", () => {
    expect(promptText(nothing)).toBe("");
  });

  it("puts the sentences in reading order, whatever was chosen first", () => {
    const parts = { ...nothing, form: "Use a list.", request: "Plan my meals." };
    expect(promptText(parts)).toBe("Plan my meals. Use a list.");
    expect(promptSentences(parts).map(({ part }) => part)).toEqual(["request", "form"]);
  });
});
