import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { focusInView } from "./focus-in-view";

describe("giving the focus", () => {
  const button = document.createElement("button");
  let place = 0;

  /** Scrolls like a browser: to the edge of the screen or to its middle, from wherever it was. */
  function scrollsTo(places: { nearest: number; center: number }) {
    vi.spyOn(button, "scrollIntoView").mockImplementation((options) => {
      place = places[(options as { block: "nearest" | "center" }).block];
    });
  }

  beforeEach(() => {
    place = 500;
    vi.spyOn(window, "scrollY", "get").mockImplementation(() => place);
    document.body.append(button);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    button.remove();
  });

  it("leaves the page where it is when the element can be seen", () => {
    scrollsTo({ nearest: 500, center: 420 });
    focusInView(button);
    expect(button).toHaveFocus();
    expect(place).toBe(500);
  });

  it("brings anything else to the middle of the screen", () => {
    scrollsTo({ nearest: 100, center: 20 });
    focusInView(button);
    expect(button).toHaveFocus();
    expect(place).toBe(20);
  });

  it("does nothing for an element that is not there", () => {
    expect(() => focusInView(null)).not.toThrow();
  });
});
