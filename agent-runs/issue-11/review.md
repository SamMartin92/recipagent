# Review: issue-11
Verdict: FAIL
Round: 1

## Acceptance criteria
- [x] "Pots/pans" row with −, number, + above the footer: `mobile/src/app/(tabs)/index.tsx:193-210`; screenshot shows it above Clear/Suggest.
- [x] Starts at 3; − disabled at 1, + disabled at 5 (opacity via `suggestDisabled`): `index.tsx:34`, `:54-60`, `:195-209`.
- [x] `getSuggestions` sends `maxPots`; Worker says "at most N pots/pans": `mobile/src/api/recipes.ts:20-25`, `proxy/src/index.ts:196-200,229`. New test asserts it.
- [x] Suggestion tap passes `maxPots` to `recipe.tsx`, which sends it to `/recipe`: `index.tsx:132`, `recipe.tsx:65`, `proxy/src/index.ts:269`.
- [x] Missing or out-of-range `maxPots` adds no pots line: `potsLine` in `proxy/src/index.ts:196-200` (not covered by a test, see minor).
- [x] Mock mode: the `if (MOCK)` lines are still first in `recipes.ts`; the new argument is ignored.
- [ ] `scripts/check.sh` passes: it fails at "typecheck mobile" (see finding 1).

## Findings (most serious first)
1. [blocker] `mobile/src/components/animated-icon.web.tsx:5`, `mobile/src/constants/theme.ts:6`: `scripts/check.sh` ends with "Failed: typecheck mobile" (TS2307 for `./animated-icon.module.css`, TS2882 for `@/global.css`). Neither file is in this diff, and the web build passes, so this looks like missing generated CSS type declarations in the environment, not a regression from this change. I did not confirm it also fails on `main`. Fix: confirm on `main`. If it also fails there, fix the check or its environment (a separate task), or Sam accepts the failure. No app code change is needed for issue-11.
2. [minor] `proxy/test/index.spec.ts`: no test for the "ignore missing or out-of-range `maxPots`" criterion (e.g. `maxPots: 9` or no `maxPots` leaves "pots/pans" out of the prompt). Fix: add one small test.
3. [minor] `agent-runs/issue-11/screenshots/ingredients.png`: the big "foodbrain." heading is overlapped by the tab bar at the top. The diff doesn't touch that area, so it is probably a capture artifact. The new row is fully visible and the Suggest button is not pushed off screen.

## Checks
- typecheck mobile: fail (2 errors, both in untouched files)
- web build: pass
- checks run before the typecheck failure (proxy and server typecheck, tests, lint): not re-verified. I only saw the tail of the output, which showed the web build passing and then the mobile typecheck failure.
- Product rules (3 suggestions in order, strict ingredients, no "pantry", chat unchanged): pass
- Worker auth, CORS and ordering untouched: pass
- Only planned files changed: pass
