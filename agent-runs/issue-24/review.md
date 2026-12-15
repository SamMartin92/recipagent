# Review: issue-24
Verdict: FAIL
Round: 1

## Acceptance criteria
- [x] Order and copy (header, Most used, input, To Use, Think for me, 3 filter rows; no subtitle, counts, Add, Clear or "(n)"): `mobile/src/app/(tabs)/index.tsx:182-275`; `ingredients.png` matches. Placeholder is "select your ingredients" per Sam's feedback (plan criterion still says "What have you got", see finding 4).
- [x] Toggle, submit and remove all use one `selected` Set: `index.tsx:57-76`, `index.tsx:129-135`.
- [x] Defaults are chopping 4 "Any", pots "Any" (6, ignored by `potsLine` at `proxy/src/index.ts:206`), oven on: `index.tsx:45-47`. Filters still reach `getSuggestions`.
- [ ] All greens `#1F6B45`: the oven switch thumb is teal in `agent-runs/issue-24/screenshots/ingredients.png` (bottom right). The `activeThumbColor` workaround (`index.tsx:289`) did not take effect, or was never checked. The implementer's log says it is unchecked.
- [x] Body text ≥16 and targets ≥44: `index.tsx` styles (`minHeight: 44`, `hitSlop` on pots buttons; their visual size is 32). Same margin everywhere via `PageMargin`.
- [ ] No clipping or sideways scroll at 375x667 with 10+ selected: not verified. The screenshot is 393 wide, and the "Level of chopping" label already wraps to two lines there. The 10+ selected test was not run.

## Findings (most serious first)
1. [blocker] `mobile/src/app/(tabs)/index.tsx:289`: the switch thumb renders teal on web, which breaks the "all greens #1F6B45" criterion. Fix: make the thumb white on web (for example `thumbColor` plus `activeThumbColor`, or the react-native-web style prop that works), then scroll the page to the oven row in the screenshot step and look at the result.
2. [blocker] `agent-runs/issue-24/log.md`: the plan's Verify steps were skipped. There is no 375x667 screenshot and no `ingredients-many.png`, so the last criterion is unproven. Fix: run `VIEWPORT=375x667 scripts/screenshots.sh agent-runs/issue-24/screenshots ingredients suggestions`, run the temporary 10+ selected test, and check for sideways scroll and wrapping.
3. [minor] `index.tsx:~299` (`choppingSlider: width 140`) and `filterLabel`: "Level of chopping" wraps onto two lines at 393 wide and will at 375. The wireframe shows one line. Fix: shrink the slider width (or let it flex) so the label fits on one line.
4. [minor] `agent-runs/issue-24/plan.md`, acceptance criterion 1: it still says input "What have you got", but the code and Sam's feedback say "select your ingredients". Fix: update the criterion text.
5. [minor] `scripts/screenshots/capture.mjs`: the plan's Verify step says to use `VIEWPORT=`, but the log reports it was "not permitted". Check that the env var passes through `scripts/screenshots.sh`.

## Checks
- `scripts/check.sh`: pass (I ran it: "All checks passed", web build OK).
- Regenerating screenshots myself: not done, the shell denied the command. The conclusions above rest on the committed screenshots.
- Checklist: no secrets, no "pantry", `app-tabs*.tsx` untouched, the Worker and server are unchanged, and only plan files changed. The remaining items are n/a.
