import { fireEvent, render, screen } from "@testing-library/react";
import Link from "next/link";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { goTo } from "@/test/navigation";
import { LinksToThisPage } from "./links-to-this-page";

vi.mock("next/navigation", () => import("@/test/navigation"));

describe("a link", () => {
  const scrollTo = vi.fn();
  beforeEach(() => {
    vi.stubGlobal("scrollTo", scrollTo.mockClear());
    // Nothing to follow links here. Next.js also stops the browser from doing it.
    const links = ["/faq", "/faq#top", "/courses", "https://example.com/faq"].map((href) => (
      <Link key={href} href={href} onClick={(event) => event.preventDefault()}>
        <span>{href}</span>
      </Link>
    ));
    render(
      <>
        <LinksToThisPage />
        {links}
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
    },
  );

  it.each(["/faq#top", "/courses", "https://example.com/faq", "text"])(
    "somewhere else does not, for example %s",
    (name) => {
      goTo("/faq");
      fireEvent.click(screen.getByText(name));
      expect(scrollTo).not.toHaveBeenCalled();
    },
  );

  it("that opens in a new tab leaves this one alone", () => {
    goTo("/faq");
    fireEvent.click(screen.getByText("/faq"), { ctrlKey: true });
    fireEvent.click(screen.getByText("/faq"), { metaKey: true });
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
