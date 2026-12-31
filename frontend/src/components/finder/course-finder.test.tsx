import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { en } from "@/content/en";
import { track } from "@/lib/analytics";
import { type CourseSlug, courseSlugs } from "@/lib/courses";
import { CourseFinder, type FinderCourse } from "./course-finder";

vi.mock("@/lib/analytics", () => ({ track: vi.fn() }));

const { finder } = en;
const { answers: who } = finder.who;
const { answers: level } = finder.familiarity;

const courses = Object.fromEntries(
  courseSlugs.map((slug) => [
    slug,
    {
      name: en.courses[slug].name,
      recommendation: en.courses[slug].recommendation,
      href: `/courses/${slug}`,
      art: null,
    },
  ]),
) as Record<CourseSlug, FinderCourse>;

const element = (
  <CourseFinder content={finder} courses={courses} compareHref="/levels" allHref="/all" />
);

function open() {
  render(element);
  const user = userEvent.setup({ delay: null });
  return (answer: string) => user.click(screen.getByLabelText(answer));
}

describe("course finder", () => {
  beforeEach(() => vi.mocked(track).mockClear());

  it("says why it recommends a course, and leads to it", async () => {
    const choose = open();
    expect(screen.getByText(finder.prompt)).toBeInTheDocument();
    await choose(who.child);

    expect(screen.getByText(en.courses["ai-for-kids"].recommendation)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View AI for Kids course" })).toHaveAttribute(
      "href",
      "/courses/ai-for-kids",
    );
    expect(screen.getByRole("link", { name: finder.seeAll })).toHaveAttribute("href", "/all");
  });

  it("knows an answer that was tapped before the scripts were ready", () => {
    const container = document.body.appendChild(document.createElement("div"));
    container.innerHTML = renderToString(element);
    // Safari does not give the focus to what is tapped.
    within(container).getByLabelText(who.child).click();
    expect(screen.getByText(finder.prompt)).toBeInTheDocument();
    render(element, { container, hydrate: true });

    expect(screen.getByRole("link", { name: "View AI for Kids course" })).toBeInTheDocument();
    expect(screen.getByLabelText(who.child)).toBeChecked();
    expect(vi.mocked(track).mock.calls).toEqual([
      ["course_finder_start"],
      ["course_finder_complete", { course: "ai-for-kids" }],
    ]);
    // The visitor did not press anything that is gone now.
    expect(document.body).toHaveFocus();
  });

  it("asks only young adults what they know, and lets them compare the levels", async () => {
    const choose = open();
    await choose(who["young-adult"]);
    expect(screen.getByText(finder.prompt)).toBeInTheDocument();
    await choose(level.basics);

    expect(screen.getByText("AI Intermediate")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: finder.compareLevels })).toHaveAttribute(
      "href",
      "/levels",
    );
    await choose(who.adult);
    expect(screen.queryByLabelText(level.basics)).not.toBeInTheDocument();
    expect(screen.getByText("AI for Adults")).toBeInTheDocument();
  });

  it("reports the start and the first result, once each, however often answers change", async () => {
    const choose = open();
    expect(track).not.toHaveBeenCalled();
    await choose(who["young-adult"]);
    expect(vi.mocked(track).mock.calls).toEqual([["course_finder_start"]]);
    await choose(level.new);
    await choose(level.basics);
    await choose(who.child);
    expect(vi.mocked(track).mock.calls).toEqual([
      ["course_finder_start"],
      ["course_finder_complete", { course: "ai-beginner" }],
    ]);
  });

  it("reports a new start after starting again", async () => {
    const choose = open();
    await choose(who.child);
    await userEvent.click(screen.getByRole("button", { name: finder.again }));
    expect(screen.getByText(finder.prompt)).toBeInTheDocument();
    await choose(who.adult);
    expect(vi.mocked(track).mock.calls).toEqual([
      ["course_finder_start"],
      ["course_finder_complete", { course: "ai-for-kids" }],
      ["course_finder_start"],
      ["course_finder_complete", { course: "ai-for-adults" }],
    ]);
  });
});
