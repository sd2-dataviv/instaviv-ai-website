import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { en } from "@/content/en";
import { site } from "@/content/site";
import { CourseSummary } from "./course-summary";

vi.mock("@/content/facts", () => import("@/test/facts"));

const { labels, ask, askNote } = en.common.facts;
const value = (label: string) => screen.getByText(label, { selector: "dt" }).nextElementSibling;

describe("what a visitor reads before the form", () => {
  it("names open facts as open, says how to ask, and calls the outline a plan", () => {
    render(<CourseSummary locale="en" content={en} slug="ai-for-kids" />);
    const { price, age, effort, languages, certificate, codingNeeded } = labels;
    for (const label of [price, age, effort, languages, certificate, codingNeeded]) {
      expect(value(label), label).toHaveTextContent(ask);
    }
    expect(screen.getByText(askNote)).toBeInTheDocument();
    const links = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
    expect(links).toEqual(
      expect.arrayContaining([site.phone.href, site.whatsapp, site.email.href]),
    );
    expect(screen.getByText(en.coursePage.outlineNote)).toBeInTheDocument();
  });

  it("shows confirmed facts, what one needs to know before, and the topics", () => {
    render(<CourseSummary locale="en" content={en} slug="ai-beginner" />);
    const course = en.courses["ai-beginner"];
    expect(value(labels.price)).toHaveTextContent("₹4,999");
    expect(value(labels.age)).toHaveTextContent(ask);
    expect(value(en.coursePage.prerequisites)).toHaveTextContent(course.prerequisites);
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(
      expect.arrayContaining(course.outline.map(({ title }) => title)),
    );
    expect(screen.queryByText(en.coursePage.outlineNote)).not.toBeInTheDocument();
  });
});
