# Chopping level slider
Slug: issue-22
Source: issue #22
Implementer effort: high
UI change: yes

## Goal
Add a 4-step "Level of chopping" slider (`@react-native-community/slider`) on the Ingredients screen under the Oven switch. Its level (1 = minimal chopping … 4 = no limit) is sent to `/suggest` and `/recipe`, and the Worker adds a prompt line the LLM interprets using guidance in the prompts.

## Acceptance criteria
- [ ] `@react-native-community/slider` is in `mobile/package.json`, added with `npx expo install`.
- [ ] Ingredients screen shows a row under "Oven" labelled exactly "Level of chopping" (Sam's wording): label, slider snapping to 1–4, and the current level's word (Minimal / Light / Some / Any). Default 4 (Any) so behaviour is unchanged until moved.
- [ ] `/suggest` and `/recipe` requests send `chopping: <1-4>`; the recipe screen gets it via a route param (missing = 4).
- [ ] Worker adds a chopping line only for integer levels 1–3; 4, missing or invalid add nothing (old builds still work).
- [ ] `SUGGEST_PROMPT` and `RECIPE_PROMPT` explain how to interpret levels 1–3.
- [ ] Proxy tests: level 1 adds the line; 4 / missing / out-of-range (e.g. 9) don't.

## Steps
1. `mobile/`: run `npx expo install @react-native-community/slider` (never plain npm install). Commit `package.json` and `package-lock.json`.
2. `proxy/src/index.ts`:
   - add `chopping?: number; // optional; older app builds don't send it` to `SuggestRequest` and `RecipeRequest`.
   - add helper `choppingLine(chopping?: number): string` after `ovenLine`, same style as `potsLine`: return `""` unless `Number.isInteger(chopping)` and 1 ≤ chopping ≤ 3; otherwise return `\nChopping level: ${chopping} of 4.`
   - append `${choppingLine(body.chopping)}` after `${ovenLine(body.oven)}` in both `handleSuggest` and `handleRecipe`.
   - in `SUGGEST_PROMPT` and `RECIPE_PROMPT`, under the oven sentence, add:
     `If a chopping level is given, respect it: 1 = minimal chopping (at most one quick cut, prefer whole, torn, grated or ready-to-use ingredients), 2 = light chopping (a few simple cuts), 3 = moderate chopping. Without a level there is no limit.`
3. `proxy/test/index.spec.ts`: copy the two oven tests. One sends `chopping: 1` and expects the body to contain "Chopping level"; an `it.each` with `{ chopping: 4 }`, `{}` and `{ chopping: 9 }` expects it not to. Mock fetch exactly as existing tests do.
4. `mobile/src/api/recipes.ts`: add a final `chopping: number` parameter to `getSuggestions` and `getRecipe` and include `chopping` in each JSON body. Mock branches unchanged.
5. `mobile/src/app/(tabs)/index.tsx`:
   - `import Slider from "@react-native-community/slider";`
   - next to `oven`: `const [chopping, setChopping] = useState(4);`
   - top-level constant `const CHOPPING_LABELS = ["Minimal", "Light", "Some", "Any"];` (index = level − 1).
   - below the Oven row, a row reusing `styles.potsRow`/`styles.potsLabel`: `<Text style={styles.potsLabel}>Level of chopping</Text>`, `<Slider style={styles.choppingSlider} minimumValue={1} maximumValue={4} step={1} value={chopping} onValueChange={setChopping} minimumTrackTintColor={GREEN} thumbTintColor={GREEN} />`, then `<Text style={styles.choppingValue}>{CHOPPING_LABELS[chopping - 1]}</Text>`.
   - styles: `choppingSlider: { flex: 2, height: 36 }`, `choppingValue: { fontSize: 15, fontWeight: "600", color: "#1a1a1a", minWidth: 64, textAlign: "right" }`.
   - pass `chopping` to `getSuggestions(...)`; add `chopping: String(chopping)` to the recipe `router.push` params.
6. `mobile/src/app/recipe.tsx`: add `chopping?: string` to the params type; pass `Number(params.chopping ?? 4)` as the last `getRecipe` arg; add `params.chopping` to the effect deps.

## Verify
- `scripts/check.sh` (typecheck, lint, proxy tests, web build: confirms the slider bundles for web).
- `scripts/screenshots.sh agent-runs/issue-22/screenshots ingredients`: "Level of chopping" row under Oven, label on one line (if it wraps, change `choppingSlider` to `flex: 1.5`), slider visible with "Any", footer still on screen.
- Read the final prompt strings: chopping line only for levels 1–3.

## Risks
- Touches the LLM prompts: the new sentence must not weaken the strict ingredients rule or the 3-suggestion order.
- New native module: Android needs a new APK build (`eas build`), not `eas update` (issue allows this). Sam does that, not the agent.
- Slider `onValueChange` may give floats on some platforms despite `step`; if the typecheck/screenshot shows that, wrap with `Math.round`.
- Live Worker only changes after Sam deploys; until then the old Worker ignores `chopping`.

## Not doing
- Chat: not strict, no chopping rule.
- Saving the level in the profile/server (screen state, like pots and oven).
- Refactoring the option rows into a shared component.

## Questions
None.
