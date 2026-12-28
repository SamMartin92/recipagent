/**
 * Welcome to Cloudflare Workers! This is your first worker.
 *
 * - Run `npm run dev` in your terminal to start a development server
 * - Open a browser tab at http://localhost:8787/ to see your worker in action
 * - Run `npm run deploy` to publish your worker
 *
 * Bind resources to your worker in `wrangler.jsonc`. After adding bindings, a type definition for the
 * `Env` object can be regenerated with `npm run cf-typegen`.
 *
 * Learn more at https://developers.cloudflare.com/workers/
 */
import { EventSourceParserStream, type EventSourceMessage } from "eventsource-parser/stream";

const MODEL = "claude-haiku-4-5";
const DEFAULT_BASICS = ["oil", "salt", "pepper"];
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function withCors(response: Response): Response {
  const res = new Response(response.body, response);
  for (const [key, value] of Object.entries(CORS_HEADERS)) res.headers.set(key, value);
  return res;
}

type SuggestRequest = {
  ingredients: string[];
  basics?: string[]; // optional; defaults to oil, salt, pepper
  diets?: string[];
  notes?: string;
  maxPots?: number; // optional; older app builds don't send it
  oven?: boolean; // optional; older app builds don't send it
  chopping?: number; // optional; older app builds don't send it
};

type Suggestion = {
  title: string;
  description: string;
  minutes: number;
};

type RecipeRequest = {
  suggestion: Suggestion;
  ingredients: string[];
  basics?: string[];
  diets?: string[];
  notes?: string;
  maxPots?: number;
  oven?: boolean; // optional; older app builds don't send it
  chopping?: number; // optional; older app builds don't send it
};

type Recipe = {
  title: string;
  minutes: number;
  servings: number;
  ingredients: string[];
  steps: string[];
};

type ChatMessage = { role: "user" | "assistant"; content: string };

type ChatRequest = {
  recipe: Recipe;           // the recipe currently on screen
  ingredients: string[];
  basics?: string[];
  messages: ChatMessage[];  // the whole chat so far, ending with the user's new message
  diets?: string[];
  notes?: string;
  stream?: boolean; // optional; older app builds don't send it and get { message }
};


// ---------- Prompts ----------

const SUGGEST_PROMPT = `Someone tells you exactly what food they have. Suggest meals they can make right now.
Strict rule: each meal may ONLY use the listed ingredients and the basics. Nothing else.
Do not add or assume any other ingredient, even common ones like onion, garlic, rice, butter or herbs.
A meal doesn't need to use every listed ingredient.
Give exactly 3 suggestions, in this order:
1. The best fit.
2. A good alternative, slightly less obvious.
3. A wildcard: a more unusual dish, still using only what's available.
Do not label or explain the order.
Each description is one short sentence. "minutes" is the total time to make it.
If a pots/pans limit is given, it is a strict maximum: never use more pots, pans or trays than that.
If the user says they have no oven, that is strict: never use an oven.
If a chopping level is given, respect it: 1 = minimal chopping (at most one quick cut, prefer whole, torn, grated or ready-to-use ingredients), 2 = light chopping (a few simple cuts), 3 = moderate chopping. Without a level there is no limit.
Strictly respect user's dietary restrictions and consider their tastes (foods they like or avoid). Never suggest a meal that violates those.`;

const RECIPE_PROMPT = `You write clear home-cooking recipes.
Strict rule: each meal may ONLY use ingredients from the two lists given (ingredients I have, and basics).
Never assume any ingredient that isn't in those lists, even common ones like onion, garlic, rice, butter or herbs.
If one of those IS in either list, it's fine to use.
Write the full recipe for exactly the dish described, matching its title and description.
Use the listed ingredients plus the basics; it doesn't need to use every ingredient.
Give each ingredient with an amount. Keep steps short, one action each, in order.
If a pots/pans limit is given, it is a strict maximum: never use more pots, pans or trays than that.
If the user says they have no oven, that is strict: never use an oven.
If a chopping level is given, respect it: 1 = minimal chopping (at most one quick cut, prefer whole, torn, grated or ready-to-use ingredients), 2 = light chopping (a few simple cuts), 3 = moderate chopping. Without a level there is no limit.
Strictly respect user's dietary restrictions and consider their tastes (foods they like or avoid). Never suggest a meal that violates those`;

const CHAT_PROMPT = `You are a cooking assistant chatting with a home cook about the recipe below.
Chat naturally and briefly, no preamble. Always reply in plain conversational sentences, never JSON.
Write plain text only, no markdown symbols like ** or #. Use simple numbered lines for steps.
Prefer what the cook has (their ingredients and basics).
If what they ask needs something extra, don't refuse or ask whether they have it: answer directly,
naming the extra ingredient, e.g. "If you have chilli flakes, add a pinch to the eggs in step 2."
If they ask for a change, write out the revised steps.
Strictly respect user's dietary restrictions and consider their tastes (foods they like or avoid). Never suggest a meal that violates those`;

// ---------- tools ----------
// A "tool" with a strict schema. We force Claude to call it, so its answer
// always arrives as JSON in exactly this shape, never as free text.
const SUGGEST_TOOL = {
  name: "give_suggestions",
  description: "Return exactly 3 meal suggestions.",
  input_schema: {
    type: "object",
    properties: {
      suggestions: {
        type: "array",
        minItems: 3,
        maxItems: 3,
        items: {
          type: "object",
          properties: {
            title: { type: "string" },
            description: { type: "string", description: "One short sentence." },
            minutes: { type: "integer", description: "Total time in minutes." },
            uses: {
              type: "array", items: { type: "string" },
              description: "Every ingredient this meal needs, each one from the list or the basics."
            },
          },
          required: ["title", "description", "minutes"],
        },
      },
    },
    required: ["suggestions"],
  },
};

const RECIPE_TOOL = {
  name: "give_recipe",
  description: "Return the full recipe.",
  input_schema: {
    type: "object",
    properties: {
      title: { type: "string" },
      minutes: { type: "integer", description: "Total time in minutes." },
      servings: { type: "integer" },
      ingredients: {
        type: "array",
        items: { type: "string", description: "Ingredient with amount, e.g. '3 eggs'." },
      },
      steps: {
        type: "array",
        items: { type: "string", description: "One short instruction." },
      },
    },
    required: ["title", "minutes", "servings", "ingredients", "steps"],
  },
};

export default {
  async fetch(request, env): Promise<Response> {
    // Browser's "may I?" check. First, before anything else.
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (request.method !== "POST") {
      return withCors(new Response("Send a POST request", { status: 405 }));
    }

    // Only logged-in users may use the LLM.
    if (!(await isLoggedIn(env, request.headers.get("Authorization")))) {
      return withCors(Response.json({ error: "Not logged in" }, { status: 401 }));
    }

    try {
      const path = new URL(request.url).pathname;
      let response: Response;
      if (path === "/suggest") response = await handleSuggest(request, env);
      else if (path === "/recipe") response = await handleRecipe(request, env);
      else if (path === "/chat") response = await handleChat(request, env);
      else response = Response.json({ error: "Not found" }, { status: 404 });

      return withCors(response);   // ← the line that was missing
    } catch (err) {
      return withCors(new Response(String(err), { status: 500 }));
    }
  },
} satisfies ExportedHandler<Env>;

function profileLines(basics: string[], diets?: string[], notes?: string): string {
  const lines = [`Basics always available: ${basics.join(", ")}.`];
  if (diets?.length) lines.push(`Diet, must be followed strictly: ${diets.join(", ")}.`);
  if (notes?.trim()) lines.push(`Tastes: ${notes.trim().slice(0, 500)}`);
  return lines.join("\n");
}

// Returns a "\n"-prefixed prompt line for a valid pots limit, or "" so old app builds still work.
function potsLine(maxPots?: number): string {
  if (!Number.isInteger(maxPots) || maxPots! < 1 || maxPots! > 5) return "";
  return `\nUse at most ${maxPots} pots/pans in total (fewer is fine).`;
}

// Returns a "\n"-prefixed prompt line only when the user has no oven; true or missing adds nothing.
function ovenLine(oven?: boolean): string {
  if (oven !== false) return "";
  return "\nNo oven: never use an oven (no baking or roasting in the oven).";
}

// Returns a "\n"-prefixed prompt line only for chopping levels 1-3; 4 (no limit), missing or invalid adds nothing.
function choppingLine(chopping?: number): string {
  if (chopping === undefined || !Number.isInteger(chopping)) return "";
  if (chopping < 1 || chopping > 3) return "";
  return `\nChopping level: ${chopping} of 4.`;
}

// ---------- Routes ----------

// POST /suggest  { ingredients: [...] }  ->  { suggestions: [3 x Suggestion] }
async function handleSuggest(request: Request, env: Env): Promise<Response> {
  const body = await request.json<SuggestRequest>();

  const ok =
    Array.isArray(body.ingredients) &&
    body.ingredients.length > 0 &&
    body.ingredients.every((i) => typeof i === "string");
  if (!ok) {
    return new Response("Request body must be { ingredients: string[] }", {
      status: 400,
    });
  }

  const basics = body.basics ?? DEFAULT_BASICS;

  const data = await callLLM(env, {
    model: MODEL,
    max_tokens: 1024,
    system: SUGGEST_PROMPT,
    tools: [SUGGEST_TOOL],
    tool_choice: { type: "tool", name: "give_suggestions" }, // must use the tool
    messages: [
      {
        role: "user",
        content: `Ingredients I have: ${body.ingredients.join(", ")}.\n${profileLines(basics, body.diets, body.notes)}${potsLine(body.maxPots)}${ovenLine(body.oven)}${choppingLine(body.chopping)}`,
      },
    ],
  });
  console.log(JSON.stringify(data, null, 2));
  // The answer is in the tool_use block's "input", already parsed as JSON.
  const toolUse = data.content?.find((block: any) => block.type === "tool_use");
  const suggestions: Suggestion[] | undefined = toolUse?.input?.suggestions;
  if (!Array.isArray(suggestions)) {
    return new Response("Model returned no suggestions", { status: 502 });
  }
  return Response.json({ suggestions });
}

async function handleRecipe(request: Request, env: Env): Promise<Response> {
  const body = await request.json<RecipeRequest>();

  const ok =
    typeof body.suggestion?.title === "string" &&
    Array.isArray(body.ingredients) &&
    body.ingredients.every((i) => typeof i === "string");
  if (!ok) {
    return new Response('Body must be { "suggestion": {...}, "ingredients": ["..."] }', { status: 400 });
  }

  const basics = body.basics ?? DEFAULT_BASICS;
  const { title, description } = body.suggestion;

  const data = await callLLM(env, {
    model: MODEL,
    max_tokens: 2048,
    system: RECIPE_PROMPT,
    tools: [RECIPE_TOOL],
    tool_choice: { type: "tool", name: "give_recipe" },
    messages: [
      {
        role: "user",
        content:
          `Dish: ${title}. ${description}\n` +
          `Ingredients I have: ${body.ingredients.join(", ")}.\n` +
          `${profileLines(basics, body.diets, body.notes)}${potsLine(body.maxPots)}${ovenLine(body.oven)}${choppingLine(body.chopping)}`,
      },
    ],
  });

  const toolUse = data.content?.find((block: any) => block.type === "tool_use");
  const recipe: Recipe | undefined = toolUse?.input;

  if (!recipe || !Array.isArray(recipe.steps)) {
    return new Response("Model returned no recipe", { status: 502 });
  }
  return Response.json({ recipe });
}

async function handleChat(request: Request, env: Env): Promise<Response> {
  const body = await request.json<ChatRequest>();

  const ok =
    Array.isArray(body.recipe?.steps) &&
    Array.isArray(body.ingredients) &&
    Array.isArray(body.messages) &&
    body.messages.length > 0 &&
    body.messages.at(-1)?.role === "user";
  if (!ok) {
    return new Response('Body must be { "recipe", "ingredients", "messages" } ending with a user message', { status: 400 });
  }

  const basics = body.basics ?? DEFAULT_BASICS;

  const llmBody = {
    model: MODEL,
    max_tokens: 2048,
    system:
      `${CHAT_PROMPT}\n\n` +
      `The user's ingredients: ${body.ingredients.join(", ")}.\n` +
      `${profileLines(basics, body.diets, body.notes)}\n\n` +
      `Recipe (for reference only; never reply in JSON):\n${JSON.stringify(body.recipe)}`,
    messages: body.messages,
  };

  if (body.stream === true) return streamChat(env, llmBody);

  const data = await callLLM(env, llmBody);
  const message = data.content?.find((block: any) => block.type === "text")?.text;
  if (typeof message !== "string") {
    return new Response("Model returned no reply", { status: 502 });
  }
  return Response.json({ message });
}

async function isLoggedIn(env: Env, auth: string | null): Promise<boolean> {
  if (!auth?.startsWith("Bearer ")) return false;
  try {
    const res = await fetch(`${env.SERVER_URL}/me/check`, {
      headers: { Authorization: auth },
    });
    return res.ok;
  } catch {
    return false; //cannot reach pc, refuse
  }
}

// Answers with the reply as plain text, sent piece by piece as the LLM writes it.
async function streamChat(env: Env, llmBody: object): Promise<Response> {
  const upstream = await postToAnthropic(env, { ...llmBody, stream: true });

  // Each pipeThrough is one conversion step:
  // bytes -> text -> events -> reply text -> bytes.
  const text = upstream.body!
    .pipeThrough(new TextDecoderStream())
    .pipeThrough(new EventSourceParserStream())
    .pipeThrough(replyTextStream())
    .pipeThrough(new TextEncoderStream());

  return new Response(text, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      // These two discourage anything in between from holding the text back.
      "Cache-Control": "no-cache, no-transform",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

// Picks the reply's text out of Anthropic's events. It fails on a broken or
// cut-off reply, so half an answer never looks like a whole one.
function replyTextStream(): TransformStream<EventSourceMessage, string> {
  let stopped = false;
  let wroteText = false;
  return new TransformStream<EventSourceMessage, string>({
    transform(message, controller) {
      const event = JSON.parse(message.data);
      if (event.type === "error") {
        throw new Error(`Anthropic stream: ${event.error?.message ?? "unknown error"}`);
      }
      if (event.type === "message_stop") stopped = true;
      if (event.type === "content_block_delta" && event.delta?.type === "text_delta") {
        wroteText = true;
        controller.enqueue(event.delta.text);
      }
    },
    // Runs once, after the last event.
    flush() {
      if (!stopped || !wroteText) throw new Error("Anthropic stream ended early");
    },
  });
}

async function callLLM(env: Env, body: object): Promise<any> {
  const response = await postToAnthropic(env, body);
  return response.json();
}

// Sends one request to Anthropic and fails on an error status.
async function postToAnthropic(env: Env, body: object): Promise<Response> {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Anthropic ${response.status}: ${await response.text()}`);
  }
  return response;
}
