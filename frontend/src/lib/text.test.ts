import { describe, expect, it } from "vitest";
import { fill, formatDate, formatNumber } from "./text";

describe("fill", () => {
  it("puts every value in its place", () => {
    expect(fill("Enroll in {course}, {n} left, {course}", { course: "AI Beginner", n: 0 })).toBe(
      "Enroll in AI Beginner, 0 left, AI Beginner",
    );
  });

  it("leaves an unknown placeholder visible, so a typo is noticed", () => {
    expect(fill("Hello {nmae}", { name: "Asha" })).toBe("Hello {nmae}");
  });
});

describe("formatNumber", () => {
  it("groups digits the Indian way", () => {
    expect(formatNumber(4999)).toBe("4,999");
    expect(formatNumber(125000)).toBe("1,25,000");
  });
});

describe("formatDate", () => {
  it("writes the date in full, on the same day in every time zone", () => {
    expect(formatDate("2026-12-30", "en")).toBe("30 December 2026");
  });
});
