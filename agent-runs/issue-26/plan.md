# Pots/pans stepper wraps round (Any → 1 → … → 5 → Any)
Slug: issue-26
Source: issue #26
Implementer effort: low
UI change: yes

## Goal
On the ingredients screen, make the "Pots/pans Max" stepper circular: pressing + on "Any" goes to 1, + on 5 goes to "Any". Today + is disabled on "Any" (the default), so from the default the only way to set a limit is pressing − five times.

## Acceptance criteria
- [ ] + cycles: Any → 1 → 2 → 3 → 4 → 5 → Any → 1 …
- [ ] − cycles the other way: Any → 5 → 4 → 3 → 2 → 1 → Any … (assumed; see Questions)
- [ ] Neither button is ever disabled or dimmed.
- [ ] Default is still "Any"; the value sent to `getSuggestions` / recipe params is unchanged (6 = Any, 1–5 = limit).

## Steps
1. `mobile/src/app/(tabs)/index.tsx`, `increasePots` (line ~80): replace the `Math.min` cap with a wrap:
   `setMaxPots((prev) => (prev === ANY_POTS ? MIN_POTS : prev + 1));`
   Why: 5 + 1 = 6 = `ANY_POTS` already, so only the Any → 1 step needs a special case.
2. Same file, `decreasePots` (line ~76): wrap the other way:
   `setMaxPots((prev) => (prev === MIN_POTS ? ANY_POTS : prev - 1));`
   Any (6) − 1 = 5 already works.
3. Add a one-line comment above the two functions: `// The stepper is circular: Any → 1 → … → 5 → Any.`
4. Same file, the two pots `Pressable`s (lines ~255–271): remove `disabled={...}` and the `&& styles.dimmed` part of each `style` (use `style={styles.potsButton}`). Keep `styles.dimmed`; the "Think for me" button still uses it.

## Verify
- `scripts/check.sh`.
- `scripts/screenshots.sh agent-runs/issue-26/screenshots ingredients`: both − and + look fully opaque (not dimmed) with the value "Any".
- By hand (web or Expo): from default, + shows 1; then + four times shows 5; + again shows Any. From default, − shows 5; − on 1 shows Any.

## Risks
- `ANY_POTS = 6` must still be what gets sent for "Any": the Worker's `potsLine()` (`proxy/src/index.ts:206`) ignores >5. Nothing here changes that.
- `MAX_POTS` stays used only to define `ANY_POTS`; don't delete it.

## Not doing
- Chopping slider or oven switch changes.
- Worker/server changes, `recipe.tsx` `maxPots ?? 3` fallback.
- Accessibility labels for the stepper buttons.

## Questions
- None blocking. The issue only describes "+"; the plan assumes "−" also wraps (1 → Any, Any → 5) so the stepper is consistently circular. If Sam wants − to stop at 1 instead, keep step 2 as the old `Math.max` and keep `disabled`/dimmed on − only.
