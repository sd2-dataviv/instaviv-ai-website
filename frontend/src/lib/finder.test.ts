import { describe, expect, it } from "vitest";
import { needsFamiliarity, recommendCourse } from "./finder";

describe("recommendCourse", () => {
  it.each([
    ["child", null, "ai-for-kids"],
    ["adult", null, "ai-for-adults"],
    ["young-adult", "new", "ai-beginner"],
    ["young-adult", "basics", "ai-intermediate"],
    ["young-adult", "advanced", "ai-advanced"],
  ] as const)("recommends for %s / %s: %s", (learner, familiarity, course) => {
    expect(recommendCourse(learner, familiarity)).toBe(course);
  });

  it("waits until the needed answers are given", () => {
    expect(recommendCourse(null, null)).toBeNull();
    expect(recommendCourse("young-adult", null)).toBeNull();
  });

  it("ignores an earlier level answer when the learner is a child or an adult", () => {
    expect(recommendCourse("child", "advanced")).toBe("ai-for-kids");
    expect(recommendCourse("adult", "new")).toBe("ai-for-adults");
  });
});

describe("needsFamiliarity", () => {
  it("asks only young adults about their level", () => {
    expect(needsFamiliarity("young-adult")).toBe(true);
    expect(needsFamiliarity("child")).toBe(false);
    expect(needsFamiliarity("adult")).toBe(false);
    expect(needsFamiliarity(null)).toBe(false);
  });
});
