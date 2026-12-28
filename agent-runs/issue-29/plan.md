# Stop the web tab bar covering the top of the Profile screen
Slug: issue-29
Source: issue #29 ("Tabs button covers text at the top of screen", no body)
Implementer effort: low
UI change: yes

## Goal
On web, the tab bar (`foodbrɐin.` + Home/Profile pill) floats over the top of every tab screen
(`position: 'absolute'` in `mobile/src/components/app-tabs.web.tsx`). Home leaves room for it
with `paddingTop: Platform.OS === "web" ? 72 : 0`. Profile has no such padding, so its first
heading "Basic ingredients" and hint text sit under the bar. Give Profile the same space, and keep
the 72 in one named constant so both screens stay in sync.

## Acceptance criteria
- [ ] On web, the "Basic ingredients" heading and its hint on Profile are fully visible below the tab bar.
- [ ] Home (ingredients and suggestions views) looks exactly as before.
- [ ] On phones (native tabs at the bottom) nothing changes: the padding is 0 off web.
- [ ] The number 72 appears once, in `constants/theme.ts`, not in screen files.

## Steps
1. `mobile/src/constants/theme.ts`: next to `BottomTabInset`, add
   `export const WebTabBarInset = Platform.OS === "web" ? 72 : 0;` with a one-line comment:
   "Space for the floating tab bar on web (app-tabs.web.tsx), so it doesn't cover screen content."
   `Platform` is already imported there (it's used by `BottomTabInset`).
2. `mobile/src/app/(tabs)/index.tsx`: in `styles.screen` replace
   `paddingTop: Platform.OS === "web" ? 72 : 0` with `paddingTop: WebTabBarInset` and import it
   from `@/constants/theme`. Remove `Platform` from the react-native import only if nothing else
   in the file uses it (check with grep first).
3. `mobile/src/app/(tabs)/profile.tsx`: change `screen` to
   `{ flex: 1, backgroundColor: "#ffffff", paddingTop: WebTabBarInset }` and import
   `WebTabBarInset` from `@/constants/theme`.

## Verify
- `scripts/check.sh` passes.
- `scripts/screenshots.sh agent-runs/issue-29/screenshots profile ingredients suggestions`:
  - profile: the "Basic ingredients" heading starts clearly below the tab bar pill
  - ingredients and suggestions: same as before (the wordmark and the "Suggestions" title are below the bar)
- (The planner could not take "before" screenshots in CI because `mobile/node_modules` was missing. Run `npm ci` in `mobile/` first if the build says "No platforms are configured to use the Metro bundler".)

## Risks
- The issue has no description. This plan assumes it means the web tab bar covering the Profile
  screen, which is the only tab screen without the top padding (its "Profile" title, which used to
  sit partly under the bar, was removed in a818e68, so the first heading is now covered). If Sam meant
  a different screen, it's a one-line `paddingTop: WebTabBarInset` on that screen.
- No product rules affected. `recipe.tsx` and `login.tsx` are outside `(tabs)`, so the bar isn't shown on them.

## Not doing
- Making the tab bar part of the layout (not `absolute`) so screens don't need padding: a bigger change to the template layout.
- `(tabs)/random.tsx`: it isn't in either tab list and centres its text, so the bar doesn't cover it.
- Measuring the bar's height at runtime instead of using 72.

## Questions
- None
