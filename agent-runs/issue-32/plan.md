# Sign-up flow: set up basics and diet after creating an account
Slug: issue-32
Source: issue #32
Implementer effort: medium
UI change: yes

## Goal
When someone logs in with a new username (which creates the account), show two short set-up screens before Home: 1) basic ingredients, 2) diet. Each screen has Skip, which goes straight to Home. Returning users go straight to Home as today.

## Acceptance criteria
- [ ] `POST /login` returns `{ token, username, isNew }`; `isNew` is true only when the account was just created.
- [ ] New account → "basics" screen: intro text exactly: "Add some basics which are always in your kitchen. Oil, Salt and Pepper are already there."; a second line above the suggestion chips and input, exactly: "Add some more ingredients which are ever present" (from Sam's feedback.md); current basics as chips (tap to remove); suggestion chips "Butter", "Garlic", "Rice" (tap to add; hidden once added); a text input + Add; "Next" and "Skip".
- [ ] "Next" → "diet" screen: the 4 diet chips (multi-select, same as Profile); "Done" and "Skip".
- [ ] Skip (either screen) and Done go to Home (tabs). Changes made before skipping are kept (saved via ProfileProvider's debounce).
- [ ] Existing user login and app restart with a saved token go straight to Home.
- [ ] Mock mode has a "new user" login; screenshots exist for both new screens.

## Steps
1. `server/src/index.ts` `/login`: return `c.json({ token, username: user.username, isNew: !existing })`. Update the comment above the route.
2. `mobile/src/api/server.ts`: `LoginResult` gets `isNew: boolean`. In `login()`, mock branch: `return username === "newcook" ? MOCK_NEW_LOGIN : MOCK_LOGIN;`.
3. `mobile/src/api/mock.ts`: add `isNew: false` to `MOCK_LOGIN`; add `MOCK_NEW_LOGIN = { token: "mock-token", username: "newcook", isNew: true }`.
4. `mobile/src/types/profile.ts`: move `DIETS` here from `(tabs)/profile.tsx` and export it; import it in `profile.tsx` (so both screens share one list). Add `export const SUGGESTED_BASICS = ["Butter", "Garlic", "Rice"];`.
5. `mobile/src/context/auth.tsx`: add state `needsSetup` (boolean, default false, NOT saved to storage). `signIn` sets it to `result.isNew`; `signOut` sets it false. Add `finishSetup()` that sets it false. Expose both in `AuthValue`. Explain to Sam: keeping it in memory means a closed app just skips set-up next time, which is fine because set-up is optional.
6. `mobile/src/app/_layout.tsx` `RootNavigator`: read `needsSetup`. Add a first group `<Stack.Protected guard={!!token && needsSetup}>` with `setup/basics` and `setup/diet` (both `headerShown: false`). Change the existing logged-in group's guard to `!!token && !needsSetup`. Why: `Stack.Protected` redirects automatically when a guard flips, so `finishSetup()` alone moves the user to Home, no manual navigation needed. Update the AGENTS.md `_layout.tsx` line to mention the new guard.
7. `mobile/src/app/setup/basics.tsx` (new): layout and styles copied from Profile's basics section (chips, add row) inside SafeAreaView + ScrollView. Use `useProfile().setProfile` with the same add/remove logic as Profile. Small helpers: `addBasic(name)`, `removeBasic(name)`. Suggestion chips = `SUGGESTED_BASICS` filtered to those not already in `profile.basics` (case-insensitive). Buttons: "Next" (green, `router.push("/setup/diet")`) and "Skip" (text button, calls `finishSetup()`).
8. `mobile/src/app/setup/diet.tsx` (new): heading "Any diet?", hint "Pick any that apply, or none.", diet chips with `toggleDiet` as in Profile. Buttons "Done" (green) and "Skip"; both call `finishSetup()`.
9. `scripts/screenshots/capture.mjs`: append two screens after `profile`: `setup-basics` (click "Log out", fill Username "newcook", Password "password123", click "Continue", wait for "Butter") and `setup-diet` (click "Next", wait for "Vegan"). Add the names to the comment in `scripts/screenshots.sh` and to the screen list in AGENTS.md.

## Verify
- `scripts/check.sh`.
- `scripts/screenshots.sh agent-runs/issue-32/screenshots login ingredients profile setup-basics setup-diet`: existing screens unchanged; basics shows Oil/Salt/Pepper chips, Butter/Garlic/Rice suggestions, input, Next and Skip; diet shows 4 chips, Done and Skip.
- By hand (local server): new username → basics → add Butter → Skip → Home; Profile shows Butter. Existing username → Home directly.

## Risks
- If the user edits before `fetchProfile` finishes, the loaded profile overwrites the edit (existing ProfileProvider behaviour). The profile load is fast and a new account's profile is the default, so low impact.
- Server and app must deploy together; an old server returns no `isNew`, which is `undefined` → falsy → straight to Home (safe).
- Don't use the word "pantry" in text or names.

## Not doing
- Separate sign-up vs log-in screens or a "confirm password" field.
- Likes/dislikes, chopping or pots/pans in set-up.
- Remembering set-up progress across app restarts.
- Refactoring Profile's chips into a shared component.

## Questions
- None blocking. Assumption: "signs up" = logging in with a new username (how accounts are created today).
