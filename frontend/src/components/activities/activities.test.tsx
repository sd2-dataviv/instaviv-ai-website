import { render, screen } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { type ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { en } from "@/content/en";
import { hi } from "@/content/hi";
import { type FruitName, fruits, teachingFruits, testFruits } from "@/lib/activities/fruits";
import { puzzles } from "@/lib/activities/patterns";
import { AgentActivity } from "./agent-activity";
import { ApplesActivity } from "./apples-activity";
import { NextWordActivity } from "./next-word-activity";
import { PatternsActivity } from "./patterns-activity";
import { PromptActivity } from "./prompt-activity";

function start(activity: ReactElement): UserEvent {
  render(activity);
  return userEvent.setup({ delay: null });
}
const button = (name: string | RegExp) => screen.getByRole("button", { name });

describe("AI for Kids: what comes next?", () => {
  const text = en.activities.patterns;

  it("helps after a wrong answer and ends with the lesson", async () => {
    const user = start(<PatternsActivity content={text} />);
    for (const { options, answer } of puzzles) {
      const wrong = options.find((shape) => shape !== answer) ?? answer;
      await user.click(button(text.shapes[wrong]));
      expect(screen.getByText(text.wrong)).toBeInTheDocument();
      // It stays in reach, but a second press changes nothing.
      expect(button(text.shapes[wrong])).toHaveAttribute("aria-disabled", "true");
      expect(button(text.shapes[wrong])).toHaveFocus();
      await user.click(button(text.shapes[wrong]));
      expect(screen.getByText(text.wrong)).toBeInTheDocument();
      await user.click(button(text.shapes[answer]));
      expect(screen.getByText(text.right)).toBeInTheDocument();
      await user.click(button(text.next));
    }
    expect(screen.getByText(text.lesson)).toBeInTheDocument();
    await user.click(button(text.again));
    expect(screen.getByText("Puzzle 1 of 4")).toBeInTheDocument();
  });
});

describe("AI Beginner: teach a computer to spot apples", () => {
  const text = en.activities.apples;

  async function teach(user: UserEvent, isApple: (fruit: FruitName) => boolean) {
    for (const fruit of teachingFruits)
      await user.click(button(isApple(fruit) ? text.yes : text.no));
  }

  it("falls for the tomato, learns from it and gets the next one right", async () => {
    const user = start(<ApplesActivity content={text} />);
    await teach(user, (fruit) => fruits[fruit].isApple);
    for (const fruit of testFruits) {
      const isTomato = fruit === "tomato";
      expect(screen.queryByText(text.correct) === null).toBe(isTomato);
      expect(screen.queryByText(new RegExp(text.tomatoNote)) !== null).toBe(isTomato);
      await user.click(button(text.next));
    }
    expect(screen.getByText(/^The computer got 3 of 4 right\./)).toBeInTheDocument();
  });

  it("really depends on the teacher: wrong examples lead to wrong guesses", async () => {
    const user = start(<ApplesActivity content={text} />);
    await teach(user, (fruit) => !fruits[fruit].isApple);
    expect(screen.getByRole("img", { name: "pink apple" })).toBeInTheDocument();
    expect(screen.getByText(`“${text.guessOther}”`)).toBeInTheDocument();
  });
});

describe.each([
  ["English", en, "The farmer goes to the farmer goes to the farmer goes to the farmer."],
  ["Hindi", hi, null],
])("AI Intermediate: guess the next word, in %s", (_, content, sentence) => {
  const text = content.activities.nextWord;

  it("builds a sentence from the most likely words and explains why it may be wrong", async () => {
    const user = start(<NextWordActivity content={text} />);
    // The shares of all suggestions are shown, and the first one is the likeliest.
    expect(screen.getAllByRole("button", { name: /%$/ }).length).toBeGreaterThan(1);
    for (let words = 1; words < 14 && screen.queryByText(text.lesson) === null; words += 1) {
      await user.click(button(text.auto));
    }
    expect(screen.getByText(text.lesson)).toBeInTheDocument();
    if (sentence) expect(screen.getByText(new RegExp(`^${sentence}$`, "i"))).toBeInTheDocument();
    await user.click(button(text.again));
    expect(screen.getByText(`${text.firstWord} …`)).toBeInTheDocument();
  });
});

describe("AI Advanced: follow an agent", () => {
  const text = en.activities.agent;

  it("asks before every step and works out the right price", async () => {
    const user = start(<AgentActivity content={text} />);
    await user.click(button(text.more));
    for (const step of Object.keys(text.steps)) {
      expect(screen.getByText(text.proposal), step).toBeInTheDocument();
      await user.click(button(text.allow));
    }
    // 32 students: 3 buses of 12 seats for ₹3,500 each, and 32 times ₹150 for the entry.
    expect(screen.getByText("The trip costs ₹15,300 for 32 students.")).toBeInTheDocument();
    expect(screen.getByText(text.lesson)).toBeInTheDocument();
  });

  it("takes a class of 8 to 60 students, and the keyboard keeps its place", async () => {
    const user = start(<AgentActivity content={text} />);
    for (const [name, limit] of [
      [text.fewer, "8"],
      [text.more, "60"],
    ] as const) {
      for (let presses = 0; presses < 15; presses += 1) await user.click(button(name));
      expect(screen.getByRole("status")).toHaveTextContent(limit);
      expect(button(name)).toHaveAttribute("aria-disabled", "true");
      expect(button(name)).toHaveFocus();
    }
  });

  it("does nothing more once it is stopped", async () => {
    const user = start(<AgentActivity content={text} />);
    await user.click(button(text.allow));
    await user.click(button(text.stop));
    expect(screen.getByText(text.stopped)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: text.allow })).not.toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });
});

describe("AI for Adults: build a better prompt", () => {
  const text = en.activities.prompt;
  const [task] = text.task.options;
  const [tone] = text.tone.options;
  const [form] = text.form.options;
  const whole = [task?.request, task?.detail, tone?.text, form?.text].join(" ");

  async function build() {
    const user = start(<PromptActivity content={text} />);
    expect(button(text.copy)).toBeDisabled();
    await user.click(screen.getByLabelText(task?.label ?? ""));
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByLabelText(tone?.label ?? ""));
    await user.click(screen.getByLabelText(form?.label ?? ""));
    return user;
  }

  it("grows from a request to four parts, which can be copied", async () => {
    const user = await build();
    expect(screen.getByText("4 of 4 parts")).toBeInTheDocument();
    expect(screen.getByText(text.lesson)).toBeInTheDocument();
    await user.click(button(text.copy));
    expect(screen.getByRole("status")).toHaveTextContent(text.copied);
    expect(await navigator.clipboard.readText()).toBe(whole);
  });

  it("says so when the app does not allow copying", async () => {
    const user = await build();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("not allowed"));
    await user.click(button(text.copy));
    expect(screen.getByRole("status")).toHaveTextContent(text.copyFailed);
  });
});
