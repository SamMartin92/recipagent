# Recipe back button shows the tab name, not "(tabs)"
Slug: issue-13
Source: issue #13
Implementer effort: low
UI change: yes

## Goal
On the Recipe screen the header back button reads "(tabs)" (the route group's name). It should name
the screen you go back to: "Home" when opened from a suggestion, "Profile" when opened from a favourite.

## Acceptance criteria
- [ ] Recipe opened from a suggestion card: back button label is "Home".
- [ ] Recipe opened from a favourite on Profile: back button label is "Profile".
- [ ] The label "(tabs)" no longer appears anywhere in the header.
- [ ] Header title is still "Recipe"; pressing back still returns to the same tab as before.

## Steps
1. `mobile/src/app/_layout.tsx`: change the `recipe` screen's `options` from an object to a function
   that React Navigation calls with the screen's `route`. Return
   `{ title: 'Recipe', headerBackTitle: <label> }`, where the label is `'Profile'` if
   `route.params` has a `favouriteId`, otherwise `'Home'`.
   - `route.params` is typed as `object | undefined`, so cast it once:
     `const params = route.params as { favouriteId?: string } | undefined;`
   - Put the choice in a small named helper above `RootNavigator`, e.g.
     `function recipeBackTitle(params?: { favouriteId?: string }): string`, so the options
     function reads as a summary (code style: one purpose per function).
   - Add a one-line comment saying *why*: by default the back label is the previous route's
     name, which for the tab group is "(tabs)"; `favouriteId` tells us which tab pushed Recipe
     (Profile pushes with `favouriteId`, Home pushes with `suggestion`/`ingredients` — see
     `(tabs)/profile.tsx:135` and `(tabs)/index.tsx:127`).
   - `headerBackTitle` is the option on the *current* screen that sets the label of its back button.
   - Labels must match the tab labels in `app-tabs.tsx` / `app-tabs.web.tsx` ("Home", "Profile").
     Those files do not change.

## Verify
- `scripts/check.sh` passes (mobile typecheck: the 2 known CSS-module errors from issue-11 may
  still appear in untouched files; note them, don't fix).
- `scripts/screenshots.sh agent-runs/issue-13/screenshots recipe` and look at the header: back
  label must read "Home", not "(tabs)".
- The Profile → favourite path isn't in the screenshot script; confirm by reading the code that
  `favouriteId` is the param profile.tsx passes.
- Explain in the log: options can be a function of `{ route }`; that's a React Navigation
  feature exposed by expo-router's `Stack.Screen`.

## Risks
- Android native header shows only an arrow (no label), so the fix is visible on web/iOS only. That's expected.
- If a third way of opening Recipe is added later, it would default to "Home".
- No product rules touched (no LLM, suggestions or recipe content changes).

## Not doing
- Reading the focused tab with `getFocusedRouteNameFromRoute` and setting a `(tabs)` title: more
  general, but needs `@react-navigation/native` imports and title mapping; overkill for two tabs.
- Adding Recipe to the screenshot script via the favourite path.
- Removing the leftover `console.log("auth:" …)` in `_layout.tsx`.

## Questions
- None
