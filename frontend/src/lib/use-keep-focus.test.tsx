import { act, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { browsers, tap } from "@/test/tap";
import { useKeepFocus } from "./use-keep-focus";

/** The answers stay from step to step, as in the course finder. The buttons do not. */
function Steps({ stored }: { stored: Promise<void> }) {
  const [step, setStep] = useState<"question" | "result" | "sent">("question");
  const container = useKeepFocus<HTMLDivElement>(step);
  return (
    <main tabIndex={-1}>
      <div ref={container}>
        {step === "sent" ? (
          <button>Send another</button>
        ) : (
          ["first", "last"].map((name) => (
            <input
              key={name}
              type="radio"
              name="answer"
              aria-label={`${name} answer`}
              onChange={() => setStep("result")}
            />
          ))
        )}
        {step === "result" && (
          <>
            <button onClick={() => setStep("question")}>Start again</button>
            <button onClick={() => void stored.then(() => setStep("sent"))}>Send</button>
          </>
        )}
      </div>
      <input aria-label="somewhere else" />
    </main>
  );
}

const button = (name: string) => screen.getByRole("button", { name });

it("notes nothing any more when the step has left the page", () => {
  const added = vi.spyOn(document, "addEventListener");
  const removed = vi.spyOn(document, "removeEventListener");
  const { unmount } = render(<Steps stored={Promise.resolve()} />);
  const clicks = added.mock.calls.filter(([type]) => type === "click");
  expect(clicks).toHaveLength(1);
  unmount();
  expect(removed.mock.calls).toEqual(expect.arrayContaining(clicks));
});

describe.each(browsers)("after a tap in %s, the focus", (browser) => {
  const open = async () => {
    const stored = Promise.withResolvers<void>();
    render(<Steps stored={stored.promise} />);
    await tap[browser](screen.getByLabelText("last answer"));
    return { answerArrives: () => act(async () => stored.resolve()) };
  };

  it("does not jump while the answer that was tapped is still there", async () => {
    await open();
    expect(button("Start again")).toBeInTheDocument();
    expect(screen.getByLabelText("first answer")).not.toHaveFocus();
  });

  it("goes to the start of the new step when the button that was tapped is gone", async () => {
    await open();
    await tap[browser](button("Start again"));
    expect(screen.getByLabelText("first answer")).toHaveFocus();
  });

  it("does so too when the new step comes later", async () => {
    const { answerArrives } = await open();
    await tap[browser](button("Send"));
    await answerArrives();
    expect(button("Send another")).toHaveFocus();
  });

  it("stays with a visitor who has gone on in the meantime", async () => {
    const { answerArrives } = await open();
    await tap[browser](button("Send"));
    act(() => screen.getByLabelText("somewhere else").focus());
    await answerArrives();
    expect(button("Send another")).toBeInTheDocument();
    expect(screen.getByLabelText("somewhere else")).toHaveFocus();
  });
});
