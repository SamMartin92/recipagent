import { Recipe, Suggestion, ChatMessage } from "../types/recipe";
import type { Profile } from "../types/profile";
import { MOCK, MOCK_CHAT_REPLY, MOCK_RECIPE, MOCK_SUGGESTIONS } from "./mock";

// App talk to Cloudfare worker here. Cloudfare calls Anthropic API to get recipes.
const PROXY_URL = process.env.EXPO_PUBLIC_PROXY_URL!;

// Every Worker request carries the login token, so the Worker can check it.
function headers(token: string) {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

function profileFields(profile: Profile) {
  return { basics: profile.basics, diets: profile.diets, notes: profile.notes };
}
  
export async function getSuggestions(token: string, ingredients: string[], profile: Profile, maxPots: number, oven: boolean, chopping: number): Promise<Suggestion[]> {
  if (MOCK) return MOCK_SUGGESTIONS;
  const response = await fetch(`${PROXY_URL}/suggest`, {
    method: "POST",
    headers: headers(token),
    body: JSON.stringify({ ingredients, maxPots, oven, chopping, ...profileFields(profile) }),
  });

  // fetch doesn't throw on 4xx/5xx, so check ourselves.
  if (!response.ok) {
    throw new Error(`Proxy error ${response.status}: ${await response.text()}`);
  }

  const data = (await response.json()) as { suggestions: Suggestion[] };
  return data.suggestions;
}

export async function getRecipe(token: string, suggestion: Suggestion, ingredients: string[], profile: Profile, maxPots: number, oven: boolean, chopping: number): Promise<Recipe> {
  if (MOCK) return MOCK_RECIPE;
  const response = await fetch(`${PROXY_URL}/recipe`, {
    method: "POST",
    headers: headers(token),
    body: JSON.stringify({ suggestion, ingredients, maxPots, oven, chopping, ...profileFields(profile) }),
  });

  // fetch doesn't throw on 4xx/5xx, so check ourselves.
  if (!response.ok) {
    throw new Error(`Proxy error ${response.status}: ${await response.text()}`);
  }

  const data = (await response.json()) as { recipe: Recipe };
  return data.recipe;
}

export async function sendChat(
  token: string,
  recipe: Recipe,
  ingredients: string[],
  profile: Profile,
  messages: ChatMessage[]
): Promise<string> {
  if (MOCK) return MOCK_CHAT_REPLY;
  const response = await fetch(`${PROXY_URL}/chat`, {
    method: "POST",
    headers: headers(token),
    body: JSON.stringify({ recipe, ingredients, ...profileFields(profile), messages }),
  });
  if (!response.ok) {
    throw new Error(`Proxy error ${response.status}: ${await response.text()}`);
  }
  const data = (await response.json()) as { message: string };
  return data.message;
}
