# Reorganise ingredient (home) screen
Slug: issue-24
Source: issue #24
Implementer effort: medium
UI change: yes

## Goal
Re-lay out `mobile/src/app/(tabs)/index.tsx` to match `docs/design/home-wireframe.png` (header → Most used → input → To Use → Think for me → 3 filter rows) in one vertical scroll. Keep the same data, API calls and suggestions view. Pots/pans gets an "Any" value.

## Acceptance criteria
- [ ] Order: header (wordmark `foodbrɐin.` left, outlined "Profile" pill right, opens the Profile tab) / "Most used" chips / input (placeholder "select your ingredients") / "To Use" chips `Name ×` / full-width "Think for me" / filter rows "Level of chopping", "Pots/pans Max", "Can use oven". No other headings or copy: the subtitle, use counts, "Add" button, "Clear" and the "(n)" count on the button are all gone.
- [ ] Tapping a Most used chip toggles it in To Use. Submitting the input adds it to To Use and clears the input. Tapping a To Use chip removes it and deselects its Most used chip (all one `selected` Set).
- [ ] Defaults: chopping 4 "Any", pots "Any" (top of range: 1–5 then Any), oven on. Filters still go to `getSuggestions` and the recipe params.
- [ ] All greens `#1F6B45` (chips, button, slider, switch track, suggestions meta). Chip and input borders `#9E9E9E`, black text, white background. All of these colours plus the page margin live in `src/constants/theme.ts`.
- [ ] Body text ≥16pt, touch targets ≥44pt (use `minHeight: 44` or `hitSlop`). Every section has the same left/right margin.
- [ ] At 375x667 there's no clipping or sideways scroll, even with 10+ selected. Works on web, including the slider.

## Steps
1. `mobile/src/constants/theme.ts`: add `export const Home = { green: "#1F6B45", border: "#9E9E9E", text: "#000000", background: "#ffffff", trackOff: "#D9D9D9" } as const;` and `export const PageMargin = Spacing.four;` (24: wireframe margin ≈ 6.5% of width).
2. `mobile/src/app/(tabs)/index.tsx`, logic:
   - `MAX_POTS = 5`; add `ANY_POTS = MAX_POTS + 1` with a comment explaining why: the Worker's `potsLine` ignores anything above 5, so sending 6 means "no limit" and the proxy doesn't change. Default `useState(ANY_POTS)`; `increasePots` caps at `ANY_POTS`; show `maxPots === ANY_POTS ? "Any" : maxPots`.
   - add `remove(name)` (deletes from `selected`); `toggle` stays as it is.
   - add `openProfile()` that calls `router.navigate("/profile")`.
   - `suggestRecipe`, `addIngredient`, `refresh` and the effect: unchanged.
3. `index.tsx`, the ingredients-view JSX: one `SafeAreaView` holding a `ScrollView` (`keyboardShouldPersistTaps="handled"`, content `paddingHorizontal: PageMargin`) with these children in order:
   - header row (`justifyContent: "space-between"`): wordmark Text + Pressable pill (border `Home.text`, radius 999, `hitSlop`).
   - "Most used" heading (16, 600) + wrapping chips from `sorted.slice(0, 12)` (top 12, per Sam); selected chips are filled green with white text, the rest white with a grey border; no counts.
   - TextInput (`minHeight: 44`, fontSize 16, border `Home.border`, radius 8).
   - "To Use" heading + `[...selected].map(name => <Pressable onPress={() => remove(name)}>` filled green chip `{name} ×` with `accessibilityLabel={\`Remove ${name}\`}`.
   - "Think for me" Pressable (`alignSelf: "stretch"`, green, radius 8, `minHeight: 48`). Keep the loading spinner, `disabled={loading}`, and the dimmed style when nothing is selected.
   - 3 rows (`flexDirection: "row"`, `alignItems: "center"`, `minHeight: 44`): label `flex: 1` left, control right. Chopping: the existing Slider (fixed `width: 140`) + value label; `maximumTrackTintColor={Home.trackOff}`. Pots: − / value / + circles, 32 wide, black, `hitSlop={6}`. Oven: `Switch` with `trackColor={{ true: Home.green, false: Home.trackOff }}` and `thumbColor="#ffffff"`. If the web thumb is still teal, add `activeThumbColor="#ffffff"` with `// @ts-expect-error react-native-web-only prop`.
4. `index.tsx` styles: replace `GREEN`/hex values with `Home.*`, remove unused styles, and keep the suggestions-view styles (now green `Home.green`).
5. `scripts/screenshots/capture.mjs`:
   - change both `"Suggest a recipe (3)"` texts to `"Think for me"`.
   - add an optional `VIEWPORT=375x667` env var that overrides the device viewport (a short comment explains why: the issue asks for iPhone SE checks).

## Verify
- `scripts/check.sh`.
- `VIEWPORT=375x667 scripts/screenshots.sh agent-runs/issue-24/screenshots ingredients suggestions`: compare `ingredients.png` with the wireframe, fix differences, and list what remains in `log.md`.
- 10+ selected: temporarily make the ingredients step click all 8 chips and submit 3 typed names, save as `ingredients-many.png`, then revert. There should be no sideways scroll, and the chips should wrap.
- Default state: pots and chopping show "Any" and oven is on. Tap "Profile" to open the Profile tab.

## Risks
- Web tab bar (absolute, top) overlaps the header; see Questions. Default: add `paddingTop` on web only (`Platform.OS === "web"`, ~72) with a comment.
- Pots "Any" = 6 relies on the Worker ignoring >5 (`proxy/src/index.ts:206`); a code comment must say so.
- The ingredients flow in the screenshot script changes text, so `suggestions`/`recipe` screenshots depend on step 5.

## Not doing
- Suggestions/recipe screens, tab bar (`app-tabs*.tsx`), Worker/server changes, a shared chip component.
- `recipe.tsx` fallback `maxPots ?? 3` (home always sends it).

## Sam's answers (feedback.md)
Keep the tab bar (web top padding). Most used = top 12. Input placeholder is "select your ingredients". Defaults are Any (pots and chopping). "To Use" heading stays always shown.

## Questions (resolved; not blocking; defaults above are used unless Sam says otherwise)
- The wireframe has a Profile pill and no tab bar. Keep the tab bar (default; on web it needs top padding), or hide it?
- "Most used": show all ingredients (default), or only the top N?
- "To Use" heading when nothing is selected: always shown (default, as in the wireframe), or hidden?
- Pots range: 1–5 + Any (default)?
