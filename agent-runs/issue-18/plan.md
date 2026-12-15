# Option for oven use
Slug: issue-18
Source: issue #18
Implementer effort: high
UI change: yes

## Goal
Add an "Oven" on/off switch next to the Pots/pans stepper on the Ingredients screen (default on). When it's off, suggestions and the recipe must never use the oven; when it's on, nothing changes (the oven is allowed, not required).

## Acceptance criteria
- [ ] Ingredients screen shows an "Oven" row with a switch under "Pots/pans", on by default.
- [ ] Switch off → `/suggest` and `/recipe` requests send `oven: false`; on → `oven: true`.
- [ ] Worker adds a strict "no oven" prompt line only when `oven === false`; `true` or missing adds nothing (old app builds still work).
- [ ] Recipe screen passes the same oven choice to `getRecipe` (via a route param, default yes).
- [ ] Proxy tests cover: `oven: false` adds the line; `true`/missing doesn't.

## Steps
1. `proxy/src/index.ts`:
   - add `oven?: boolean` to `SuggestRequest` and `RecipeRequest` (comment: optional, older builds don't send it).
   - add helper `ovenLine(oven?: boolean): string` next to `potsLine`, same style: returns `"\nNo oven: never use an oven (no baking or roasting in the oven)."` only when `oven === false`, else `""`.
   - append `${ovenLine(body.oven)}` after `${potsLine(body.maxPots)}` in both `handleSuggest` and `handleRecipe`.
   - in `SUGGEST_PROMPT` and `RECIPE_PROMPT`, under the pots/pans sentence add: `If the user says they have no oven, that is strict: never use an oven.`
2. `proxy/test/index.spec.ts`: copy the two pots tests into an oven test (`oven: false` → body contains "No oven") and an `it.each` for `oven: true` / missing → body does not contain "No oven". Mock fetch exactly as the existing tests do; never call the real API.
3. `mobile/src/api/recipes.ts`: add a final `oven: boolean` parameter to `getSuggestions` and `getRecipe`, include `oven` in each JSON body. Mock branches stay as they are (they already return fixed data).
4. `mobile/src/app/(tabs)/index.tsx`:
   - import `Switch` from `react-native` (built-in on/off control; works on web too).
   - `const [oven, setOven] = useState(true);` next to `maxPots` (screen state only, like pots).
   - below the pots row add a row reusing `styles.potsRow` / `styles.potsLabel`: `<Text>Oven</Text>` + `<Switch value={oven} onValueChange={setOven} trackColor={{ true: GREEN }} />`. `GREEN` is declared below the component; that's fine since it's used at render time.
   - pass `oven` to `getSuggestions(...)`, and add `oven: oven ? "1" : "0"` to the recipe `router.push` params.
5. `mobile/src/app/recipe.tsx`: add `oven?: string` to the params type; call `getRecipe(..., params.oven !== "0")` (missing = yes); add `params.oven` to the effect deps.

## Verify
- `scripts/check.sh` (proxy tests included).
- `scripts/screenshots.sh agent-runs/issue-18/screenshots ingredients`: Oven row with switch on, below Pots/pans, footer not pushed off-screen.
- Read the final prompt strings: the "no oven" line appears only for `oven === false`.

## Risks
- Touches the LLM prompts (strict recipe rule). The new line must not weaken the "only listed ingredients" rule or the 3-suggestion order.
- Live Worker only changes after Sam deploys it; until then the app sends `oven` and the old Worker ignores it (harmless).
- Recipes opened from Favourites don't call `getRecipe`, so no change there.

## Not doing
- Chat (`/chat`, `sendChat`): chat isn't strict, so no oven rule there.
- Saving the oven choice in the profile/server; it is screen state like pots.
- Refactoring `potsRow` styles into a shared "option row".

## Questions
None.
