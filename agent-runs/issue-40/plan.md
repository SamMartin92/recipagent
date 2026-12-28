# Sign-up flow: set up basics and diet after creating an account
Slug: issue-40
Source: issue #40 (its body is the old issue-32 plan plus new screen text; updated here for the current code)
Implementer effort: medium
UI change: yes

## Goal
When someone logs in with a new username (which creates the account), show two short set-up screens before Home: 1) basic ingredients, 2) diet. Both can be skipped. Returning users go straight to Home as today.

## Acceptance criteria
- [ ] `POST /login` returns `{ token, username, isNew }`; `isNew` is true only when the account was just created.
- [ ] A new account lands on **basics** (not diet). Its text is exactly "Add some basics which are always in your kitchen. Oil, Salt and Pepper are already there." and, lower down, "Add some more ingredients which are ever present".
- [ ] Basics shows current basics as chips (tap to remove), suggestion chips Butter, Garlic and Rice (tap to add, hidden once added), a text input with Add, then Next and Skip.
- [ ] Next opens **diet**: the 4 diet chips (multi-select, same as Profile), Done and Skip.
- [ ] Done, and Skip on either screen, land on Home. Changes made before skipping are kept.
- [ ] Logging in to an existing account, or restarting with a saved token, goes straight to Home.

## Steps
An unmerged earlier version exists: `git log -p -1 6853db3 -- mobile server scripts`. Use it as a reference, but don't merge or cherry-pick it: `main` has moved on (Favourites and My Tastes screens). Where it differs from these steps, follow the steps.

1. `server/src/index.ts`, `/login`: return `{ token, username: user.username, isNew: !existing }`. Update the comment above the route.
2. `mobile/src/api/mock.ts`: add `isNew: false` to `MOCK_LOGIN`. Add `MOCK_NEW_LOGIN = { token: "mock-token", username: "newcook", isNew: true }`.
3. `mobile/src/api/server.ts`: add `isNew: boolean` to `LoginResult`. The mock branch of `login()` returns `MOCK_NEW_LOGIN` when the username is `newcook`, otherwise `MOCK_LOGIN`.
4. `mobile/src/types/profile.ts`: move `DIETS` here from `(tabs)/profile.tsx`, export it, and import it there, so both screens share one list. Add `export const SUGGESTED_BASICS = ["Butter", "Garlic", "Rice"];`.
5. `mobile/src/context/auth.tsx`: add `needsSetup` state (default false). `signIn` sets it to `result.isNew`, `signOut` sets it to false, and a new `finishSetup()` sets it to false. Expose `needsSetup` and `finishSetup`. Comment why it isn't saved to storage: closing the app mid set-up just skips it, which is fine because it's optional.
6. `mobile/src/app/_layout.tsx`, `RootNavigator`:
   - Add a first group `<Stack.Protected guard={!!token && needsSetup}>` with `setup/basics` and `setup/diet` (both `headerShown: false`). Change the existing logged-in group's guard to `!!token && !needsSetup`; keep all four of its screens.
   - Before the `if (loading)` return, add a `useEffect` that calls `router.replace("/setup/basics")` when `token && needsSetup`. Why: in the earlier version the guard alone landed on `setup/diet`.
   - Leaving set-up needs no navigation code: `finishSetup()` flips the guards and the router moves to an allowed screen.
7. `mobile/src/app/setup/basics.tsx` (new): `SafeAreaView` + `ScrollView` (`keyboardShouldPersistTaps="handled"`), styles copied from Profile without `WebTabBarInset`. Top to bottom: heading "Basic ingredients", first text, basics chips, second text, suggestion chips, add row, Next (green, `router.push("/setup/diet")`), Skip (plain text button, `finishSetup`). Helpers: `addBasic(name)` (trims, ignores duplicates in any case), `addTypedBasic()`, `removeBasic(name)`. Suggestions are `SUGGESTED_BASICS` minus those already in `profile.basics`, ignoring case.
8. `mobile/src/app/setup/diet.tsx` (new): same layout. Heading "Any diet?", hint "Pick any that apply, or none.", diet chips with `toggleDiet` as in Profile, Done (green) and Skip, both calling `finishSetup`.
9. On both new screens, add `width: "100%", maxWidth: 448, alignSelf: "center"` to `content`, as in `login.tsx`, so they don't stretch on a PC.
10. `scripts/screenshots/capture.mjs`: append three entries at the **end** of `SCREENS` (they change who is logged in):
    - `setup-basics`: `page.evaluate(() => localStorage.clear())`, `goto(baseUrl)`, log in as `newcook` / `password123`, wait for exact text "Butter".
    - `setup-diet`: click exact "Next", wait for exact text "Vegan".
    - `setup-done`: click exact "Done", wait for "Think for me" or an ingredient such as "Eggs" to be visible. This proves set-up ends on Home.
11. `scripts/screenshots.sh` (comment) and `AGENTS.md`: add the three names to the screen lists. In `AGENTS.md`, also list the two `setup/` screens and update the `_layout.tsx` guard description.

## Verify
- `scripts/check.sh`.
- `scripts/screenshots.sh agent-runs/issue-40/screenshots login ingredients profile setup-basics setup-diet setup-done`. The first three look unchanged, `setup-basics` has both texts word for word, and `setup-done` shows Home. Vegetarian is already selected on `setup-diet` because the mock profile has it.
- By hand, for Sam (local server): new username → add Butter → Skip → Home, and Profile lists Butter. Log out, log in again → straight to Home.

## Risks
- The router picks the screen when a guard flips, and it picked wrongly once. The `setup-basics` and `setup-done` screenshots guard against this.
- An edit made before `fetchProfile` finishes is overwritten by the loaded profile. This is existing behaviour and unlikely here.
- Set-up only appears once the server is updated too. With an old server `isNew` is missing, so new users go straight to Home (safe).

## Not doing
- Separate sign-up and log-in screens, or a "confirm password" field.
- My Tastes, chopping or pots/pans in set-up.
- Remembering set-up progress across restarts.
- Sharing chip components or styles between Profile and set-up.
- Removing the `console.log` in `_layout.tsx` that prints the session token. Worth its own issue.

## Questions
None. Assumptions: "signs up" means logging in with a new username, and the two sentences at the end of the issue are the exact basics screen text.
