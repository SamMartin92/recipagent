// Mock mode: with EXPO_PUBLIC_MOCK=1 the api/ functions return the fixed data
// below instead of calling the network. Used for screenshots and offline demos.
// Never deploy a build made with this flag on.
//
// "import type" is erased at build time, so server.ts can import this file
// without a circular import at runtime.
import type { FavouriteSummary, Ingredient, LoginResult } from "./server";
import type { Profile } from "../types/profile";
import type { Recipe, Suggestion } from "../types/recipe";

// Expo replaces process.env.EXPO_PUBLIC_* with its value when the app is built.
export const MOCK = process.env.EXPO_PUBLIC_MOCK === "1";

export const MOCK_LOGIN: LoginResult = { token: "mock-token", username: "sam", isNew: false };

// Logging in as "newcook" in mock mode behaves like creating a new account.
export const MOCK_NEW_LOGIN: LoginResult = { token: "mock-token", username: "newcook", isNew: true };

export const MOCK_PROFILE: Profile = {
  basics: ["Oil", "Salt", "Pepper"],
  diets: ["Vegetarian"],
  notes: "I like spicy food and garlic. No mushrooms please.",
};

export const MOCK_INGREDIENTS: Ingredient[] = [
  { name: "Eggs", useCount: 9 },
  { name: "Rice", useCount: 7 },
  { name: "Tomatoes", useCount: 6 },
  { name: "Onion", useCount: 5 },
  { name: "Garlic", useCount: 5 },
  { name: "Spinach", useCount: 3 },
  { name: "Feta", useCount: 2 },
  { name: "Chickpeas", useCount: 1 },
];

// Exactly 3, in the product order. Nothing marks which is which.
export const MOCK_SUGGESTIONS: Suggestion[] = [
  {
    title: "Spinach and Feta Omelette",
    description: "Fluffy eggs folded around wilted spinach, garlic and crumbled feta.",
    minutes: 15,
    uses: ["Eggs", "Spinach", "Garlic", "Feta", "Oil", "Salt", "Pepper"],
  },
  {
    title: "Tomato Egg Fried Rice",
    description: "Day-old rice stir-fried with soft scrambled eggs and sweet tomatoes.",
    minutes: 20,
    uses: ["Rice", "Eggs", "Tomatoes", "Onion", "Oil", "Salt", "Pepper"],
  },
  {
    title: "Chickpea Shakshuka",
    description: "Eggs poached in a spiced tomato and chickpea sauce.",
    minutes: 30,
    uses: ["Eggs", "Tomatoes", "Chickpeas", "Onion", "Garlic", "Oil", "Salt", "Pepper"],
  },
];

export const MOCK_RECIPE: Recipe = {
  title: "Spinach and Feta Omelette",
  minutes: 15,
  servings: 2,
  ingredients: ["4 eggs", "2 handfuls of spinach", "1 clove of garlic", "50g feta", "Oil", "Salt", "Pepper"],
  steps: [
    "Beat the eggs with a pinch of salt and pepper.",
    "Heat a little oil in a pan and soften the chopped garlic for 30 seconds.",
    "Add the spinach and stir until it wilts, then tip it onto a plate.",
    "Pour the eggs into the pan and cook on medium heat until almost set.",
    "Add the spinach and feta to one half, fold over and serve.",
  ],
};

export const MOCK_CHAT_REPLY =
  "Yes, you can make it serve 4: use 8 eggs, double the spinach and feta, and cook it in two batches. If you have chilli flakes, a pinch with the garlic works well.";

// Sends the mock reply word by word, like the real stream, until cancelled.
export async function mockChatStream(onText: (text: string) => void, signal: AbortSignal) {
  for (const [i, word] of MOCK_CHAT_REPLY.split(" ").entries()) {
    await new Promise((resolve) => setTimeout(resolve, 60));
    if (signal.aborted) return;
    onText(i === 0 ? word : ` ${word}`);
  }
}

export const MOCK_FAVOURITES: FavouriteSummary[] = [
  { id: 1, title: "Tomato Egg Fried Rice", minutes: 20 },
  { id: 2, title: "Chickpea Shakshuka", minutes: 30 },
];
