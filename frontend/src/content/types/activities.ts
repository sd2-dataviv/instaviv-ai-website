import { type AgentStep } from "@/lib/activities/agent";
import { type FruitName } from "@/lib/activities/fruits";
import { type ShapeName } from "@/lib/activities/patterns";

export interface AssistantContent {
  readonly name: string;
  readonly label: string;
  readonly learner: string;
  readonly opening: { readonly question: string; readonly answer: string };
  /** Follow-up questions the visitor can tap. `lang` is set when the text is in another language. */
  readonly followUps: readonly {
    readonly question: string;
    readonly answer: string;
    readonly lang?: string;
  }[];
  readonly suggestions: string;
  readonly caution: string;
  readonly human: string;
  readonly again: string;
}

/** Text around an activity: the same parts for all five. */
export interface ActivityIntro {
  readonly title: string;
  readonly intro: string;
  /** What the learner should take away. Shown at the end. */
  readonly lesson: string;
  readonly again: string;
}

/** AI for Kids: what comes next in the row? */
export interface PatternsContent extends ActivityIntro {
  readonly progress: string;
  readonly question: string;
  readonly missing: string;
  readonly right: string;
  readonly wrong: string;
  readonly next: string;
  readonly shapes: Record<ShapeName, string>;
}

/** AI Beginner: teach a computer to spot apples. */
export interface ApplesContent extends ActivityIntro {
  readonly question: string;
  readonly yes: string;
  readonly no: string;
  readonly progress: string;
  readonly testing: string;
  readonly guessApple: string;
  readonly guessOther: string;
  readonly because: string;
  readonly correct: string;
  readonly wrong: string;
  readonly tomatoNote: string;
  readonly learned: string;
  readonly next: string;
  readonly score: string;
  readonly examples: string;
  readonly examplesEmpty: string;
  readonly labelApple: string;
  readonly labelOther: string;
  readonly fruits: Record<FruitName, string>;
}

/** AI Intermediate: guess the next word. The model is built from `story`, in any language. */
export interface NextWordContent extends ActivityIntro {
  readonly storyTitle: string;
  readonly story: string;
  readonly firstWord: string;
  readonly sentence: string;
  readonly question: string;
  readonly end: string;
  readonly auto: string;
}

/** AI Advanced: follow an agent step by step. */
export interface AgentContent extends ActivityIntro {
  readonly task: string;
  readonly students: string;
  readonly fewer: string;
  readonly more: string;
  readonly proposal: string;
  readonly allow: string;
  readonly stop: string;
  readonly stopped: string;
  readonly answer: string;
  readonly tools: Record<"prices" | "calculator", string>;
  readonly steps: Record<AgentStep, { readonly plan: string; readonly result: string }>;
}

/** AI for Adults: build a better prompt. */
export interface PromptContent extends ActivityIntro {
  readonly task: {
    readonly question: string;
    readonly options: readonly {
      readonly label: string;
      readonly request: string;
      readonly detail: string;
    }[];
  };
  readonly detail: { readonly question: string; readonly add: string };
  readonly tone: PromptChoice;
  readonly form: PromptChoice;
  readonly result: string;
  /** Stands where the prompt appears later. */
  readonly empty: string;
  readonly strength: string;
  readonly copy: string;
  readonly copied: string;
  readonly copyFailed: string;
  readonly privacy: string;
}

export interface PromptChoice {
  readonly question: string;
  readonly options: readonly { readonly label: string; readonly text: string }[];
}

export interface ActivitiesContent {
  readonly patterns: PatternsContent;
  readonly apples: ApplesContent;
  readonly nextWord: NextWordContent;
  readonly agent: AgentContent;
  readonly prompt: PromptContent;
}
