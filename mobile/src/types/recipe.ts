// Shapes shared with the Worker (proxy/src/index.ts). 
export type Suggestion = {
  title: string;
  description: string;
  minutes: number;
  uses?: string[]; // ingredients the meal needs; optional because the Worker doesn't require it
};

export type Recipe = {
  title: string;
  minutes: number;
  servings: number;
  ingredients: string[];
  steps: string[];
};

export type ChatMessage = { role: "user" | "assistant"; content: string };

// One recipe and its chat. Kept in memory while the app is open.
export type RecipeSession = {
  recipe: Recipe;
  ingredients: string[];
  savedId: number | null; // favourite id, or null when not saved
  messages: ChatMessage[];
  sending: boolean; // true while a reply is being written
};