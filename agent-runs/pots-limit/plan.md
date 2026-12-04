# Pots limit stepper on Ingredients screen
Slug: pots-limit
Source: prompt
Implementer effort: high
UI change: yes

## Goal
Let the user choose how many pots/pans they're willing to use (stepper: 1–5 or "Open" = no limit, default Open) on the Ingredients screen. The value is sent to the Worker and respected by suggestions, the recipe and chat prompts.

## Acceptance criteria
- [ ] Ingredients screen shows a "Pots & pans" stepper (− value +) cycling 1, 2, 3, 4, 5, Open (+ from 5 gives Open; − from Open gives 5). Default Open. Session-only state (no server/DB/Profile change).
- [ ] `/suggest`, `/recipe` and `/chat` request bodies include `pots` (number 1–5), or omit it when Open.
- [ ] Worker prompts tell the model to use at most `pots` pots/pans; if `pots` is missing (Open) the prompt line is omitted, so Open behaves exactly like today and old clients keep working.
- [ ] Suggestion order and rules unchanged (3, unlabelled, strict ingredients); chat stays non-strict.
- [ ] Recipe screen uses the same pots value as chosen when suggestions were requested; favourites opened by `favouriteId` fall back to Open (no limit) for chat.
- [ ] No use of the word "pantry".

## Steps
1. `proxy/src/index.ts`: add `pots?: number` to `SuggestRequest`, `RecipeRequest`, `ChatRequest`. Add helper `potsLine(pots?: number)` returning `""` unless it's a finite integer 1–5 (clamp/validate server-side), else `Use at most ${pots} pot(s) or pan(s) in total; count every pot, pan and tray.`
2. `proxy/src/index.ts`: append `potsLine(body.pots)` to the user message in `handleSuggest` and `handleRecipe`, and to the system string in `handleChat` (next to `profileLines`). Keep CORS wrapping untouched. Note: Haiku follows user-message constraints best, so don't change the system prompts.
3. `proxy/test/index.spec.ts`: add tests (LLM mocked, never real API): pots=1 appears in the outgoing Anthropic body for each route; missing/invalid pots (0, "x", 99, null) adds no pots line.
4. `mobile/src/api/recipes.ts`: add a `pots: number | null` param to `getSuggestions`, `getRecipe`, `sendChat` and include it in each JSON body (`JSON.stringify` drops `undefined`, so pass `pots: pots ?? undefined`).
5. `mobile/src/app/(tabs)/index.tsx`: add `const [pots, setPots] = useState<number | null>(null)` (null = Open); render a stepper row (− Pressable, text "Pots & pans: {pots ?? "Open"}", + Pressable) above the footer. Use a small `const STEPS = [1,2,3,4,5,null]` and move by index (clamped at both ends) instead of arithmetic; pass `pots` to `getSuggestions`; add `pots` to the router params only when not null (`...(lastPots !== null && { pots: String(lastPots) })`) when opening a suggestion (store the value used at request time, e.g. `lastPots` state like `lastIngredients`). Reuse existing styles/GREEN; hide stepper in the suggestions view.
6. `mobile/src/app/recipe.tsx`: add `pots?: string` to `useLocalSearchParams`; `const pots = params.pots ? Number(params.pots) : null`; pass to `getRecipe` and `sendChat`; add `params.pots` is not needed in the effect deps beyond what's read.

## Verify
- `scripts/check.sh` (lint, types, proxy tests).
- Manual: `wrangler dev`, curl `/suggest` with `pots: 1` and confirm the logged Anthropic request contains the pots line.
- Screenshots: Ingredients screen with stepper at Open (default) and at 1 (web build); suggestions → recipe flow with pots=1.
- Check Open sends no `pots` key at all.

## Risks
- Touches LLM prompts (high effort): must not weaken strict-ingredient rule or the 3-suggestion order.
- A model can't truly guarantee pot counts; wording is a soft constraint.
- Worker change only goes live after `npx wrangler deploy` (agents never deploy; Sam does). Deploy the Worker before the app update, otherwise it's just ignored (safe).
- Android: JS-only, so `eas update` suffices.

## Not doing
- Saving pots in Profile/server DB.
- Chopping amount option.
- Labelling or highlighting anything in suggestions.

## Questions
None
