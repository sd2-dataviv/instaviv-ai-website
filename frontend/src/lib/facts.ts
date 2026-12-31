import { type CourseFacts, type Fact } from "@/content/facts";
import { type CommonContent, type FactKey } from "@/content/types";
import { fill, formatNumber } from "./text";

function when<T>(fact: Fact<T>, format: (value: T) => string): string | null {
  return fact.status === "confirmed" ? format(fact.value) : null;
}

const formatters: Record<FactKey, (facts: CourseFacts, common: CommonContent) => string | null> = {
  price: (facts, { facts: text }) =>
    when(facts.price, (amount) => fill(text.price, { amount: formatNumber(amount) })),
  age: (facts, { facts: text }) =>
    when(facts.age, ({ from, to }) =>
      to === undefined ? fill(text.ageFrom, { from }) : fill(text.ageRange, { from, to }),
    ),
  effort: (facts, { facts: text }) =>
    when(facts.effort, ({ weeks, hoursPerWeek }) =>
      fill(text.effort, { weeks, hours: hoursPerWeek }),
    ),
  languages: (facts, { languages }) =>
    when(facts.languages, (codes) => codes.map((code) => languages[code]).join(", ")),
  certificate: (facts, { facts: text }) =>
    when(facts.certificate, (offered) => (offered ? text.yes : text.no)),
  codingNeeded: (facts, { facts: text }) =>
    when(facts.codingNeeded, (needed) => (needed ? text.codingNeeded : text.codingNotNeeded)),
  selfPaced: (facts, { facts: text }) => when(facts.selfPaced, () => text.yes),
  assistant: (facts, { facts: text }) => when(facts.assistant, () => text.yes),
};

/** What visitors want to know before they decide. The rest is a benefit, not an open question. */
export const mustKnowFacts: readonly FactKey[] = [
  "price",
  "age",
  "effort",
  "languages",
  "certificate",
  "codingNeeded",
];

/** The confirmed value in the language of the page, or null when the owner has not confirmed it. */
export function factText(key: FactKey, facts: CourseFacts, common: CommonContent): string | null {
  return formatters[key](facts, common);
}
