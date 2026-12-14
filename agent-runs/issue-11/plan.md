# Pots/pans limit on the Ingredients screen
Slug: issue-11
Source: issue #11
Implementer effort: high (changes the LLM prompts)
UI change: yes

## Goal
Add a "Pots/pans" counter (− / +, range 1–5, default 3) to the Ingredients screen. Its value is sent to the Worker as a strict maximum (not an exact count) on the pots and pans the suggested dishes may use.

## Acceptance criteria
- [ ] Ingredients screen shows a row labelled "Pots/pans" with a − button, the number, and a + button, above the footer.
- [ ] Starts at 3. − does nothing at 1 and + does nothing at 5 (the buttons look disabled at the limits).
- [ ] `getSuggestions` sends `maxPots` in the `/suggest` body; the Worker prompt says dishes may use AT MOST that many pots/pans (fewer is fine).
- [ ] Tapping a suggestion passes `maxPots` to `recipe.tsx`, which sends it to `/recipe` so the full recipe keeps to the same limit.
- [ ] The Worker ignores a missing or out-of-range `maxPots` (no pots line in the prompt) so old app builds keep working.
- [ ] Mock mode still works (mock branches unchanged; the new argument is simply ignored).
- [ ] `scripts/check.sh` passes.

## Steps
1. `mobile/src/app/(tabs)/index.tsx`:
   - Add `const [maxPots, setMaxPots] = useState(3);` plus constants `MIN_POTS = 1`, `MAX_POTS = 5`.
   - Add two small helpers `decreasePots()` / `increasePots()`, each clamping with `Math.max` / `Math.min`.
   - Render a row between the add-ingredient row and the footer: `Text "Pots/pans"`, `Pressable "−"`, `Text {maxPots}`, `Pressable "+"`. Use `disabled={maxPots === MIN_POTS}` (and the max equivalent) with an opacity style, like `suggestDisabled`.
   - Pass `maxPots` to `getSuggestions(token, chosen, profile, maxPots)`.
   - In the suggestion card's `router.push` params add `maxPots: String(maxPots)` (route params are strings).
   - Don't reset `maxPots` after suggesting; it is screen state only (not saved to the server).
2. `mobile/src/api/recipes.ts`: add a `maxPots: number` parameter to `getSuggestions` and `getRecipe`, and include `maxPots` in each JSON body. Leave the `if (MOCK)` lines first, as they are.
3. `mobile/src/app/recipe.tsx`: add `maxPots?: string` to the `useLocalSearchParams` type; in the suggestion branch call `getRecipe(token, suggestion, list, profile, Number(params.maxPots ?? 3))`. Add `params.maxPots` to the effect's dependency list. The favourite branch is unchanged.
4. `proxy/src/index.ts`:
   - Add `maxPots?: number` to `SuggestRequest` and `RecipeRequest`.
   - Add a helper `potsLine(maxPots?: number): string` that returns `""` unless `maxPots` is an integer 1–5, otherwise e.g. `"Use at most ${maxPots} pots/pans in total (fewer is fine)."`.
   - Append `potsLine(body.maxPots)` to the user message in `handleSuggest` and `handleRecipe` (on its own line, only when non-empty).
   - In `SUGGEST_PROMPT` and `RECIPE_PROMPT` add one sentence: "If a pots/pans limit is given, it is a strict maximum: never use more pots, pans or trays than that." Chat stays unchanged.
5. `proxy/test/index.spec.ts`: add a test that mocks `fetch` (first call `/me/check` → 200, second call Anthropic → a `tool_use` response with 3 suggestions), POSTs `/suggest` with `maxPots: 2`, and asserts the Anthropic request body contains "at most 2 pots". Never call the real API.

## Verify
- `scripts/check.sh`.
- `scripts/screenshots.sh agent-runs/issue-11/screenshots ingredients` and check the row is visible, labelled "Pots/pans", shows 3, and fits on an iPhone-size screen without pushing the Suggest button off.

## Risks
- Touches the suggest and recipe prompts: the 3-suggestion order, "no labels/no opener" and strict-ingredients rules must stay worded as they are.
- Haiku may still drift on counting pots; the limit is best-effort from the prompt.
- The live Worker only changes after Sam deploys; deploy the Worker before the app, or old Worker just ignores `maxPots` (harmless).

## Not doing
- Saving the pots value to the profile/server (issue asks for it on the Ingredients screen only).
- Applying the limit to chat (chat is not strict).
- Re-checking pots for saved favourites.
- The "amount of chopping" option.

## Questions
- None. (Assumed: the value is not persisted, and the recipe call gets the same limit so the full recipe matches the suggestion. Sam can drop step 3 and the `/recipe` part of steps 2 and 4 if the limit should apply to suggestions only.)
