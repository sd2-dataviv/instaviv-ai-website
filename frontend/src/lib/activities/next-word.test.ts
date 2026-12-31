import { describe, expect, it } from "vitest";
import { sentenceEnd, splitWords, trainWordModel } from "./next-word";

describe("next word model", () => {
  const model = trainWordModel("The cat sleeps. The cat eats. The dog sleeps.");

  it("ranks the words that followed by how often they did", () => {
    expect(model.get("the")).toEqual([
      { word: "cat", share: 2 / 3 },
      { word: "dog", share: 1 / 3 },
    ]);
  });

  it("knows when a sentence ended, and does not continue across it", () => {
    expect(model.get("sleeps")).toEqual([{ word: sentenceEnd, share: 1 }]);
    expect(model.has(sentenceEnd)).toBe(false);
  });

  it("suggests going on before stopping when both are equally likely", () => {
    const words = trainWordModel("Cats sleep. Cats sleep well.").get("sleep");
    expect(words?.map(({ word }) => word)).toEqual(["well", sentenceEnd]);
  });

  it("has nothing to say about a word it never saw", () => {
    expect(model.get("bird")).toBeUndefined();
  });

  it("reads Hindi, including its full stop and vowel signs", () => {
    const hindi = trainWordModel("किसान खेत जाता है। किसान पानी देता है।");
    expect(hindi.get("किसान")?.map(({ word }) => word)).toEqual(["खेत", "पानी"]);
    expect(hindi.get("है")).toEqual([{ word: sentenceEnd, share: 1 }]);
  });

  it("cuts a text into words without losing anything", () => {
    const story = "The cat sleeps. किसान जाता है।";
    expect(splitWords(story)).toContain("cat");
    expect(splitWords(story)).toContain("किसान");
    expect(splitWords(story).join("")).toBe(story);
  });
});
