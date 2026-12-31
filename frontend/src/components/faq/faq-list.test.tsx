import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { en } from "@/content/en";
import { courseSlugs } from "@/lib/courses";
import { FaqList } from "./faq-list";

vi.mock("@/content/facts", () => import("@/test/facts"));

it("answers a question about an open fact for every course, and guesses nothing", () => {
  const price = en.faq.items.filter(({ fact }) => fact === "price");
  render(<FaqList items={price} content={en} />);
  const answers = courseSlugs.map((slug) => [
    slug,
    screen.getByText(en.courses[slug].name, { selector: "dt" }).nextElementSibling?.textContent,
  ]);
  expect(Object.fromEntries(answers)).toEqual({
    "ai-for-kids": "Ask us",
    "ai-beginner": "₹4,999",
    "ai-intermediate": "Ask us",
    "ai-advanced": "Ask us",
    "ai-for-adults": "Ask us",
  });
});
