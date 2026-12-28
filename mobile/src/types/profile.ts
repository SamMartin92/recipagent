// The user's profile. Sent to the Worker so the LLM can follow it.
export type Profile = {
  basics: string[]; // ingredients always available, 
  diets: string[]; // empty = no restrictions
  notes: string; // free-text tastes (likes and dislikes), edited on My Tastes
};

export const DEFAULT_PROFILE: Profile = {
  basics: ["Oil", "Salt", "Pepper"],
  diets: [],
  notes: "",
};

// Shared by the Profile screen and the new-account set-up screens.
export const DIETS = ["Vegetarian", "Vegan", "Pescatarian", "Gluten-free"];

// One-tap suggestions on the set-up basics screen.
export const SUGGESTED_BASICS = ["Butter", "Garlic", "Rice"];