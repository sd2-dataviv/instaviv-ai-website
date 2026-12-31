/** Example prices for the class trip. The agent only knows them after looking them up. */
export const tripPrices = { seats: 12, bus: 3500, entry: 150 } as const;

export type AgentStep = "prices" | "buses" | "transport" | "entry" | "total";
export type AgentTool = "prices" | "calculator";

/** What the agent has found out so far. */
export interface Findings {
  readonly prices?: typeof tripPrices;
  readonly buses?: number;
  readonly transport?: number;
  readonly entry?: number;
  readonly total?: number;
}

export interface AgentAction {
  readonly step: AgentStep;
  readonly tool: AgentTool;
  /** What the agent knows once the tool has answered. */
  readonly run: () => Findings;
}

/**
 * The loop of an agent in its smallest form: look at what is known, pick the next missing piece,
 * use a tool to get it. Returns null when the task is done.
 */
export function nextAction(students: number, known: Findings): AgentAction | null {
  const { prices, buses, transport, entry, total } = known;
  if (!prices) {
    return { step: "prices", tool: "prices", run: () => ({ ...known, prices: tripPrices }) };
  }
  const calculate = (step: AgentStep, result: Findings): AgentAction => ({
    step,
    tool: "calculator",
    run: () => ({ ...known, ...result }),
  });
  if (buses === undefined) return calculate("buses", { buses: Math.ceil(students / prices.seats) });
  if (transport === undefined) return calculate("transport", { transport: buses * prices.bus });
  if (entry === undefined) return calculate("entry", { entry: students * prices.entry });
  if (total === undefined) return calculate("total", { total: transport + entry });
  return null;
}
