# Chopping level control
Slug: issue-20
Source: issue #20
Implementer effort: high
UI change: yes

## Goal
Add a 4-level "Chopping" control to the Ingredients screen (1 = minimal … 4 = no limit, default 4). The level goes to `/suggest` and `/recipe`. The Worker turns it into prompt guidance that the LLM interprets. Level 4 or missing adds nothing, so behaviour is unchanged.

## Acceptance criteria
- [ ] Ingredients screen shows a "Chopping" row under "Oven" with 4 tappable steps: `Minimal`, `Light`, `Some`, `Any`. `Any` (4) is selected by default and the selected step is green.
- [ ] `/suggest` and `/recipe` requests send `chopping: 1|2|3|4`.
- [ ] Worker adds one guidance line for levels 1–3. Level 4, missing or invalid values (e.g. 0, 7, "a") add nothing, so old app builds still work.
- [ ] Recipe screen passes the same level to `getRecipe` (via route param `chopping`, default 4).
- [ ] Proxy tests cover: level 1 adds the line; 4, missing and out-of-range don't.

## Steps
1. `proxy/src/index.ts`:
   - add `chopping?: number; // optional; older app builds don't send it` to `SuggestRequest` and `RecipeRequest`.
   - add a `CHOPPING_GUIDANCE: Record<number, string>` const next to the helpers:
     1: `"Chopping: minimal. Choose dishes needing little or no knife work (at most a couple of quick cuts); prefer whole, torn, grated, mashed or ready-to-use ingredients."`
     2: `"Chopping: light. A few quick, rough cuts are fine; avoid fine dicing, mincing or slicing many ingredients."`
     3: `"Chopping: moderate. Normal chopping is fine, but avoid long or fiddly prep (e.g. finely dicing lots of vegetables, julienne)."`
   - add helper `choppingLine(chopping?: number): string` after `ovenLine`, same style as `potsLine`: return `""` unless `Number.isInteger(chopping)` and 1 ≤ chopping ≤ 3; otherwise return `` `\n${CHOPPING_GUIDANCE[chopping]}` ``. Comment: level 4 means "no limit", so it adds nothing.
   - append `${choppingLine(body.chopping)}` after `${ovenLine(body.oven)}` in both `handleSuggest` and `handleRecipe`.
   - in `SUGGEST_PROMPT` and `RECIPE_PROMPT`, under the oven sentence add: `If a chopping level is given, follow it closely: pick dishes and methods whose prep matches how much chopping the user wants to do.` (In RECIPE_PROMPT, say "write steps" instead of "pick dishes".)
2. `proxy/test/index.spec.ts`: copy the oven tests. `chopping: 1` → body contains `"Chopping: minimal"`. `it.each` over `chopping: 4`, `chopping: 9` and missing → body does not contain `"Chopping:"`. Mock fetch the same way the existing tests do.
3. `mobile/src/api/recipes.ts`: add a final `chopping: number` parameter to `getSuggestions` and `getRecipe`, and include `chopping` in each JSON body. Leave the mock branches unchanged.
4. `mobile/src/app/(tabs)/index.tsx`:
   - add `const CHOPPING_LEVELS = ["Minimal", "Light", "Some", "Any"];` next to `MAX_POTS` (index + 1 = level sent).
   - add `const [chopping, setChopping] = useState(4);` next to `oven` (screen state only).
   - below the Oven row add `<View style={styles.potsRow}>` with `<Text style={styles.potsLabel}>Chopping</Text>` and a `<View style={styles.choppingSteps}>` that maps `CHOPPING_LEVELS` to `Pressable`s. Each one: `key={label}`, `onPress={() => setChopping(i + 1)}`, style `[styles.choppingStep, chopping === i + 1 && styles.choppingStepSelected]`, and a `Text` using `styles.choppingStepText` / `styles.choppingStepTextSelected`.
   - add the styles: `choppingSteps: { flexDirection: "row", gap: 4 }`, plus step/selected styles modelled on `chip` / `chipSelected` (paddingVertical 6, paddingHorizontal 10, fontSize 13) so the row fits on an iPhone width.
   - pass `chopping` to `getSuggestions(...)` and add `chopping: String(chopping)` to the recipe `router.push` params.
5. `mobile/src/app/recipe.tsx`: add `chopping?: string` to the params type. Call `getRecipe(..., Number(params.chopping ?? 4))` and add `params.chopping` to the effect deps.

## Verify
- `scripts/check.sh` (includes the proxy tests).
- `scripts/screenshots.sh agent-runs/issue-20/screenshots ingredients`: Chopping row below Oven with `Any` selected, all 4 steps on one line, footer still visible.
- Read the final prompt strings: a chopping line appears only for levels 1–3.

## Risks
- This touches the LLM prompts. The chopping guidance is a preference, not a strict rule like the ingredients rule. It must not weaken "only listed ingredients", the "exactly 3" rule or the order. It applies to all 3 suggestions, including the wildcard, because it limits effort, like pots/oven.
- The issue says "slider". A real slider needs a new native package (`@react-native-community/slider`), which means a new APK build. Four tap steps act like a 4-stop slider, work on web and native, and can ship with `eas update`. If Sam wants a real draggable slider, that's a follow-up.
- The live Worker only changes after Sam deploys it. Until then, the old Worker ignores `chopping`, which is harmless.

## Not doing
- Chat: chat isn't strict, so it gets no chopping line.
- Saving the level in the profile/server; it is screen state, like pots and oven.
- Refactoring `potsRow` styles into a shared option-row component.

## Questions
None.
