import { describe, expect, it } from "vitest";
import { type AgentStep, type Findings, nextAction } from "./agent";

function runAll(students: number) {
  const steps: AgentStep[] = [];
  let known: Findings = {};
  for (let action = nextAction(students, known); action; action = nextAction(students, known)) {
    steps.push(action.step);
    known = action.run();
  }
  return { steps, known };
}

describe("trip planning agent", () => {
  it("looks up the prices first and then works through what is missing", () => {
    expect(runAll(28).steps).toEqual(["prices", "buses", "transport", "entry", "total"]);
  });

  it.each([
    [28, 3, 14_700],
    [24, 2, 10_600],
    [25, 3, 14_250],
    [8, 1, 4_700],
  ])("calculates the trip for %i students: %i buses, %i rupees", (students, buses, total) => {
    expect(runAll(students).known).toMatchObject({ buses, total });
  });

  it("does nothing before its step is allowed", () => {
    const known: Findings = {};
    nextAction(28, known);
    expect(known).toEqual({});
  });
});
