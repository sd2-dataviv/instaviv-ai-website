import { describe, expect, it } from "vitest";
import { locales } from "@/i18n/config";
import { sentenceEnd, trainWordModel } from "@/lib/activities/next-word";
import { consentVersion } from "@/lib/enquiry";
import { contents, textsOf } from "@/test/copy";
import { en } from "./en";
import { hi } from "./hi";
import { type Content } from "./types";

const placeholders = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(String).sort();

describe.each(locales)("copy in %s", (locale) => {
  const content = contents[locale];

  it("says as much as the English copy, with the same placeholders", () => {
    const shape = (copy: Content) =>
      textsOf(copy)
        // Marks a sample in another language. Which one that is depends on the language of the page.
        .filter(([place]) => !place.endsWith(".lang"))
        .map(([place, text]) => [place, ...placeholders(text)].join(" "));

    expect(shape(content)).toEqual(shape(en));
  });

  it("has no empty text", () => {
    expect(textsOf(content).filter(([, text]) => text.trim() === "")).toEqual([]);
  });

  it("has a story that always gives the next-word activity a way to go on", () => {
    const { story, firstWord } = content.activities.nextWord;
    const model = trainWordModel(story);
    const sentence = [firstWord];
    while (sentence.at(-1) !== sentenceEnd && sentence.length < 14) {
      const [likeliest] = model.get(sentence.at(-1) ?? "") ?? [];
      expect(likeliest, `after “${sentence.join(" ")}”`).toBeDefined();
      sentence.push(likeliest?.word ?? sentenceEnd);
    }
    // More than one way to go on, or there would be nothing to choose.
    expect(model.get(firstWord)?.length).toBeGreaterThan(1);
  });
});

it("leaves no English text on Hindi pages", () => {
  // Names stay as they are: of the courses, of AI Labs, WhatsApp and the company.
  const names = [
    /^common\.(nav\.aiLabs|contact\.whatsapp|footer\.rights)$/,
    /^courses\.[^.]+\.(name|shortName)$/,
    /^(youngAdults|labs)\.heading\.title$/,
    // The assistant can switch the language. This answer shows it.
    /^assistant\.(name|followUps\.1\..+)$/,
    /\.fact$/,
  ];
  const english = textsOf(contents.hi)
    .filter(([place]) => !names.some((name) => name.test(place)))
    .filter(([, text]) => /[a-z]/i.test(text.replace(/\{\w+\}/g, "")))
    .filter(([, text]) => !/\p{Script=Devanagari}/u.test(text));
  expect(english).toEqual([]);
});

it("gives the consent text a new version when its words change", () => {
  // Every enquiry stores the version, so that we can tell what the visitor agreed to. After a change
  // of the text, set a new `consentVersion` in `lib/enquiry.ts` and then update this test.
  expect({ consentVersion, en: en.enroll.form.labels.consent, hi: hi.enroll.form.labels.consent })
    .toMatchInlineSnapshot(`
      {
        "consentVersion": "2026-12-30",
        "en": "I agree that Instaviv AI Private Limited may contact me by phone, WhatsApp or email about this enquiry.",
        "hi": "मैं सहमत हूँ कि Instaviv AI Private Limited इस पूछताछ के बारे में मुझसे फ़ोन, WhatsApp या ईमेल पर संपर्क कर सकती है।",
      }
    `);
});
