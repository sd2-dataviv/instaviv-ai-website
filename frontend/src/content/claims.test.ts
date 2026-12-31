import { describe, expect, it } from "vitest";
import { type Locale, locales } from "@/i18n/config";
import { courseAudience, courseSlugs } from "@/lib/courses";
import { contents, textsOf } from "@/test/copy";
import { courseFacts, type Fact } from "./facts";

/**
 * What the site may say about the courses. A list in here grows only together with the owner's
 * answer in `docs/CONTENT_TO_CONFIRM.md`.
 */

it("publishes only the facts that the owner has confirmed", () => {
  const youngAdult = { selfPaced: true, assistant: true };
  const published = Object.entries(courseFacts).map(([slug, { outlineApproved, ...facts }]) => {
    const confirmed = Object.entries(facts as Record<string, Fact<unknown>>).flatMap(
      ([name, fact]) => (fact.status === "confirmed" ? [[name, fact.value]] : []),
    );
    return [
      slug,
      { ...Object.fromEntries(confirmed), ...(outlineApproved && { outlineApproved }) },
    ];
  });
  expect(Object.fromEntries(published)).toEqual({
    "ai-for-kids": {},
    "ai-beginner": youngAdult,
    "ai-intermediate": youngAdult,
    "ai-advanced": youngAdult,
    "ai-for-adults": { age: { from: 30 }, codingNeeded: false },
  });
});

/** Own pace and the AI learning assistant belong to the three young-adult courses. */
const claims: Record<Locale, RegExp> = {
  en: /self.?paced|(own|your) pace|learning assistant|AI tutor/i,
  hi: /रफ़्तार|गति|असिस्टेंट|सहायक/,
};
const youngAdults: Record<Locale, RegExp> = { en: /young-adult/i, hi: /युवाओं के/ };

describe.each(locales)("copy in %s", (locale) => {
  const content = contents[locale];

  it.each(courseSlugs)("claims own pace and the assistant for the right course: %s", (slug) => {
    const allowed = courseAudience[slug] === "young-adults";
    expect(claims[locale].test(JSON.stringify(content.courses[slug]))).toBe(allowed);
  });

  it("names the young-adult courses wherever it claims own pace or the assistant", () => {
    // The courses have a test of their own. A question and its answer are read together.
    const elsewhere = /^(courses|youngAdults|assistant|faq)\./;
    const statements = [
      ...textsOf(content).filter(([place]) => !elsewhere.test(place)),
      ...content.faq.items.map((item) => [item.question, item.question + item.answer] as const),
    ];
    const unnamed = statements
      .filter(([, text]) => claims[locale].test(text) && !youngAdults[locale].test(text))
      .map(([place]) => place);
    expect(unnamed).toEqual([
      // Labels that stand beside the name of the course.
      "common.facts.labels.selfPaced",
      "common.facts.labels.assistant",
      // The slogan of the proposal.
      "home.meta.title",
      "home.hero.subtitle",
      // The page adds "Young-adult courses" to both, and the text below the title says so too.
      "home.benefits.selfPaced",
      "home.benefits.assistant",
      "home.assistant.title",
    ]);
  });

  it("mentions a price, a duration or a certificate only where it claims nothing", () => {
    const promise = /₹|\d+\s*(weeks?|months?|हफ़्त|महीन)|certificate|सर्टिफ़िकेट/i;
    const elsewhere = /^(activities|privacy)\.|\.fact$/;
    const places = textsOf(content)
      .filter(([place, text]) => promise.test(text) && !elsewhere.test(place))
      .map(([place]) => place);
    expect(places).toEqual([
      "common.facts.labels.certificate",
      "common.facts.price",
      "faq.meta.description",
      "faq.items.8.question",
    ]);
  });
});
