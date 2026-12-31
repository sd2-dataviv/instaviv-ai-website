import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { en } from "@/content/en";
import { site } from "@/content/site";
import { AssistantExample } from "./assistant-example";

const { assistant } = en;

describe("example conversation with the learning assistant", () => {
  it("says that it is an example, that AI can be wrong, and how to reach a person", () => {
    render(<AssistantExample content={assistant} avatar={null} contactHref={site.whatsapp} />);
    expect(screen.getByText(assistant.label)).toBeInTheDocument();
    expect(screen.getByText(assistant.caution)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: assistant.human })).toHaveAttribute(
      "href",
      site.whatsapp,
    );
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("answers each question once, then starts over", async () => {
    render(<AssistantExample content={assistant} avatar={null} contactHref={site.whatsapp} />);
    const user = userEvent.setup({ delay: null });
    for (const { question, answer, lang } of assistant.followUps) {
      await user.click(screen.getByRole("button", { name: question }));
      expect(screen.queryByRole("button", { name: question })).not.toBeInTheDocument();
      // A screen reader needs the language of the answer to pronounce it.
      expect(screen.getByText(answer).getAttribute("lang")).toBe(lang ?? null);
    }

    await user.click(screen.getByRole("button", { name: assistant.again }));
    expect(screen.getAllByRole("button")).toHaveLength(assistant.followUps.length);
    expect(screen.getByText(assistant.opening.answer)).toBeInTheDocument();
  });
});
