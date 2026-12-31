import { type ActivitiesContent } from "../types";

export const activities: ActivitiesContent = {
  patterns: {
    title: "What comes next?",
    intro: "Look at the row together. Can you find the pattern and the missing picture?",
    progress: "Puzzle {current} of {total}",
    question: "Which picture belongs in the empty place?",
    missing: "empty place",
    right: "Yes! You found the pattern.",
    wrong: "Not quite. Say the row out loud. Where does it start again?",
    next: "Next puzzle",
    lesson:
      "You looked at what came before and worked out what comes next. Computers learn in a similar way: they look for patterns in many, many examples.",
    again: "Play again",
    shapes: { star: "star", moon: "moon", rocket: "rocket", planet: "planet" },
  },
  apples: {
    title: "Teach a computer to spot apples",
    intro:
      "You are the teacher. Show the computer six fruits and tell it which ones are apples. Then see what it has learned from you.",
    question: "Is this an apple?",
    yes: "Yes, an apple",
    no: "No, something else",
    progress: "Example {current} of {total}",
    testing: "The computer’s turn: {current} of {total}",
    guessApple: "I think this is an apple.",
    guessOther: "I think this is not an apple.",
    because: "It looks most like the {fruit} you showed me.",
    correct: "Right!",
    wrong: "Not quite. This is a {fruit}.",
    tomatoNote: "A tomato is round and red, just like many apples.",
    learned: "I will remember this one.",
    next: "Next fruit",
    score: "The computer got {right} of {total} right.",
    examples: "What you have taught so far",
    examplesEmpty: "Nothing yet. Your examples will appear here.",
    labelApple: "apple",
    labelOther: "not an apple",
    lesson:
      "The computer never learned what an apple is. It only compared each fruit with your examples. Better examples lead to better guesses, and that is the heart of machine learning.",
    again: "Teach it again",
    fruits: {
      "red-apple": "red apple",
      banana: "banana",
      "green-apple": "green apple",
      orange: "orange",
      strawberry: "strawberry",
      pear: "pear",
      "pink-apple": "pink apple",
      lemon: "lemon",
      tomato: "tomato",
      "cherry-tomato": "cherry tomato",
    },
  },
  nextWord: {
    title: "Guess the next word",
    intro:
      "This little computer has read one short story. Build a sentence with it. It can only suggest words that came next in the story.",
    storyTitle: "The story it has read",
    story:
      "The farmer goes to the field in the morning. The farmer gives water to the plants. The plants grow in the sun. In the evening the farmer goes to the market. The market is full of people. The people buy fresh mangoes.",
    firstWord: "the",
    sentence: "Your sentence",
    question: "After “{word}”, the story went on with:",
    end: "end of the sentence",
    auto: "Take the most likely word",
    lesson:
      "Your sentence may sound right without being true. The computer only knows which word often follows another. Large language models learn from far more text and look at many words at once, but they also choose likely words. That is why their answers need checking.",
    again: "Build another sentence",
  },
  agent: {
    title: "Follow an agent step by step",
    intro:
      "This small agent works out what a class trip costs. It may only do what you allow, one step at a time. The prices are made up.",
    task: "What does the trip cost for {students} students?",
    students: "Number of students",
    fewer: "Fewer students",
    more: "More students",
    proposal: "The agent would like to do this next:",
    allow: "Allow this step",
    stop: "Stop the agent",
    stopped:
      "You stopped the agent and it did nothing more. Every agent should have a stop button.",
    answer: "The trip costs ₹{total} for {students} students.",
    tools: { prices: "Price list", calculator: "Calculator" },
    steps: {
      prices: {
        plan: "I do not know any prices yet. I will look at the price list.",
        result: "A bus has {seats} seats and costs ₹{bus}. Entry costs ₹{entryPrice} per student.",
      },
      buses: {
        plan: "How many buses do we need? I will divide {students} students by {seats} seats.",
        result: "{students} ÷ {seats}, rounded up: {buses}",
      },
      transport: {
        plan: "Now I will work out the cost of the buses.",
        result: "{buses} × ₹{bus} = ₹{transport}",
      },
      entry: {
        plan: "Next, the entry for everyone.",
        result: "{students} × ₹{entryPrice} = ₹{entry}",
      },
      total: {
        plan: "Last step: I will add both amounts.",
        result: "₹{transport} + ₹{entry} = ₹{total}",
      },
    },
    lesson:
      "An agent repeats the same loop: look at what it knows, choose the next step, use a tool, look at the result. The more it may do on its own, the more important it is that people can check it and stop it.",
    again: "Plan another trip",
  },
  prompt: {
    title: "Build a better prompt",
    intro:
      "A prompt is the request you give to an AI tool. Choose the parts and watch a vague request turn into a clear one.",
    task: {
      question: "What do you need?",
      options: [
        {
          label: "A message to a teacher",
          request: "Write a message to my child’s class teacher.",
          detail: "My child has a fever and will be absent for two days. Ask for the homework.",
        },
        {
          label: "Dinners for the week",
          request: "Plan vegetarian dinners for five days.",
          detail:
            "We are four people, have 30 minutes each evening and shop at an ordinary local market.",
        },
        {
          label: "An offer for my shop",
          request: "Write an offer for my small clothing shop.",
          detail:
            "All cotton kurtas cost 20 percent less from Friday to Sunday. We are open from 10 am to 8 pm.",
        },
      ],
    },
    detail: { question: "What can the AI not know?", add: "Add these details:" },
    tone: {
      question: "How should it sound?",
      options: [
        { label: "Friendly", text: "Use a warm and friendly tone." },
        { label: "Formal", text: "Use a polite and formal tone." },
        { label: "Very simple", text: "Use very simple words." },
      ],
    },
    form: {
      question: "What should the answer look like?",
      options: [
        { label: "Short", text: "Keep it under 60 words." },
        { label: "A list", text: "Answer with a list." },
        { label: "Three versions", text: "Give me three versions to choose from." },
      ],
    },
    result: "Your prompt",
    empty: "Say what you need, and your prompt starts to grow here.",
    strength: "{count} of {total} parts",
    copy: "Copy the prompt",
    copied: "Copied. Paste it into the AI tool you use.",
    copyFailed: "Copying did not work here. Please select the text above and copy it.",
    privacy: "Leave out names, phone numbers, passwords and account numbers.",
    lesson:
      "Task, details, tone and form: these four parts turn a vague request into a clear one. Check the answer before you use it, because AI tools can be wrong.",
    again: "Start over",
  },
};
