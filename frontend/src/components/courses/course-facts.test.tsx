import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { en } from "@/content/en";
import { type CourseSlug } from "@/lib/courses";
import { CourseFacts } from "./course-facts";

vi.mock("@/content/facts", () => import("@/test/facts"));

const { labels, askTitle } = en.common.facts;

function show(slug: CourseSlug) {
  render(
    <CourseFacts
      slug={slug}
      common={en.common}
      labels={en.coursePage}
      prerequisites="Nothing"
      method="With small projects"
    />,
  );
}
const known = () => screen.getAllByRole("term").map((term) => term.textContent);
const open = () => screen.getAllByRole("listitem").map((item) => item.textContent);

describe("facts of a course", () => {
  it("names what is not confirmed and offers ways to ask", () => {
    show("ai-for-kids");
    expect(known()).toEqual([en.coursePage.prerequisites, en.coursePage.method]);
    expect(screen.getByText(askTitle)).toBeInTheDocument();
    expect(open()).toEqual(
      expect.arrayContaining([
        labels.price,
        labels.age,
        labels.effort,
        labels.languages,
        labels.certificate,
        labels.codingNeeded,
      ]),
    );
    const ways = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
    expect(ways).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^tel:/),
        expect.stringMatching(/^mailto:/),
        expect.stringMatching(/^https:\/\/wa\.me\//),
      ]),
    );
  });

  it("does not hint at a benefit that the course does not have", () => {
    show("ai-for-kids");
    expect(screen.queryByText(labels.selfPaced)).not.toBeInTheDocument();
    expect(screen.queryByText(labels.assistant)).not.toBeInTheDocument();
  });

  it("shows the value of what is confirmed", () => {
    show("ai-beginner");
    const fee = screen.getByText(labels.price).closest("div");
    expect(fee && within(fee).getByRole("definition")).toHaveTextContent("₹4,999");
    expect(known()).toEqual(expect.arrayContaining([labels.certificate, labels.selfPaced]));
    expect(open()).not.toContain(labels.price);
  });
});
