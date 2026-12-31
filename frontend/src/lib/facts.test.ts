import { describe, expect, it } from "vitest";
import { en } from "@/content/en";
import { confirmed, type CourseFacts } from "@/content/facts";
import { hi } from "@/content/hi";
import { type FactKey, factKeys } from "@/content/types";
import { openFacts } from "@/test/facts";
import { factText } from "./facts";

const known: CourseFacts = {
  price: confirmed(14999),
  age: confirmed({ from: 8, to: 14 }),
  effort: confirmed({ weeks: 6, hoursPerWeek: 3 }),
  languages: confirmed(["en", "hi"]),
  certificate: confirmed(false),
  codingNeeded: confirmed(true),
  selfPaced: confirmed(true),
  assistant: confirmed(true),
  outlineApproved: true,
};

describe("factText", () => {
  it.each(factKeys)("has no text for an open fact: %s", (key) => {
    expect(factText(key, openFacts, en.common)).toBeNull();
  });

  it("writes confirmed facts in the language of the page", () => {
    const written = (copy: typeof en) =>
      Object.fromEntries(factKeys.map((key: FactKey) => [key, factText(key, known, copy.common)]));

    expect(written(en)).toMatchInlineSnapshot(`
      {
        "age": "8 to 14 years",
        "assistant": "Yes",
        "certificate": "No",
        "codingNeeded": "Some coding",
        "effort": "6 weeks, about 3 hours a week",
        "languages": "English, Hindi",
        "price": "₹14,999",
        "selfPaced": "Yes",
      }
    `);
    expect(written(hi)).toMatchInlineSnapshot(`
      {
        "age": "8 से 14 साल",
        "assistant": "हाँ",
        "certificate": "नहीं",
        "codingNeeded": "थोड़ी कोडिंग",
        "effort": "6 हफ़्ते, हर हफ़्ते करीब 3 घंटे",
        "languages": "अंग्रेज़ी, हिंदी",
        "price": "₹14,999",
        "selfPaced": "हाँ",
      }
    `);
  });

  it("can leave the age open at the top", () => {
    expect(factText("age", { ...openFacts, age: confirmed({ from: 30 }) }, en.common)).toBe("30+");
  });
});
