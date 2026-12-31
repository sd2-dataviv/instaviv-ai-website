import { fireEvent, render, screen } from "@testing-library/react";
import Link from "next/link";
import { type MouseEvent } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { goTo } from "@/test/navigation";
import { LinksToThisPage } from "./links-to-this-page";

vi.mock("next/navigation", () => import("@/test/navigation"));

/** Keys that open a link somewhere else, or save what it leads to. */
const otherUses = [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }];

/** The links that are left to Next.js. It ignores those that somebody else has taken care of. */
const leftToNext = vi.fn();
function follow(event: MouseEvent<HTMLAnchorElement>) {
  if (!event.defaultPrevented) leftToNext(event.currentTarget.getAttribute("href"));
  event.preventDefault();
}
const linksTo = (...addresses: string[]) =>
  addresses.map((href) => (
    <Link key={href} href={href} onClick={follow}>
      <span>{href}</span>
    </Link>
  ));

const scrollTo = vi.fn();
const scrollIntoView = vi.fn();
beforeEach(() => {
  vi.stubGlobal("scrollTo", scrollTo.mockClear());
  scrollIntoView.mockClear();
  vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(function (this: Element) {
    scrollIntoView(this.id);
  });
  leftToNext.mockClear();
});

describe("a link", () => {
  beforeEach(() => {
    render(
      <>
        <LinksToThisPage />
        {linksTo("/faq", "/courses", "https://example.com/faq")}
        <p>text</p>
      </>,
    );
  });

  it.each(["/faq", "/faq#fees", "/faq?fbclid=abc123"])(
    "to the page that is open leads to its top, at %s",
    (address) => {
      goTo(address);
      fireEvent.click(screen.getByText("/faq"));
      expect(scrollTo).toHaveBeenCalledExactlyOnceWith(0, 0);
      expect(leftToNext).toHaveBeenCalledExactlyOnceWith("/faq");
    },
  );

  it.each(["/courses", "https://example.com/faq", "text"])(
    "somewhere else does not, for example %s",
    (name) => {
      goTo("/faq");
      fireEvent.click(screen.getByText(name));
      expect(scrollTo).not.toHaveBeenCalled();
    },
  );

  it.each(otherUses)("that opens somewhere else leaves this page alone, with %o", (key) => {
    goTo("/faq");
    fireEvent.click(screen.getByText("/faq"), key);
    expect(scrollTo).not.toHaveBeenCalled();
  });
});

describe("a link to a place in the page that is open", () => {
  const complete = "/courses/ai-beginner#activity";
  const elsewhere = "/courses/ai-for-kids#activity";

  beforeEach(() => {
    render(
      <>
        <LinksToThisPage />
        {linksTo("#activity", complete, elsewhere)}
        <section id="activity" tabIndex={-1} />
      </>,
    );
  });

  it("leads there every time, and Back leads to where the visitor was", () => {
    goTo("/courses/ai-beginner?fbclid=abc123");
    const pages = window.history.length;
    for (const name of ["#activity", "#activity", complete]) {
      scrollIntoView.mockClear();
      fireEvent.click(screen.getByText(name));
      expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith("activity");
      expect(document.activeElement?.id).toBe("activity");
    }
    expect(window.location.search + window.location.hash).toBe("?fbclid=abc123#activity");
    expect(window.history.length).toBe(pages + 1);
    // It would remember the place and open the next page there.
    expect(leftToNext).not.toHaveBeenCalled();
  });

  it("is nothing special on another page", () => {
    goTo("/courses/ai-beginner");
    fireEvent.click(screen.getByText(elsewhere));
    expect(leftToNext).toHaveBeenCalledExactlyOnceWith(elsewhere);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it.each(otherUses)("can be opened somewhere else, with %o", (key) => {
    goTo("/courses/ai-beginner");
    fireEvent.click(screen.getByText("#activity"), key);
    expect(leftToNext).toHaveBeenCalledExactlyOnceWith("#activity");
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
