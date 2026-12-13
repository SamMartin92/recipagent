# Rename "Log out" button to "Sign out" and make it pink
Slug: issue-9
Source: issue #9
Implementer effort: low
UI change: yes

## Goal
On the Profile screen, the red button at the bottom reads "Log out (<username>)". Change its label to "Sign out (<username>)" and its background from red to pink (Sam's comment: "make the button pink"). What the button does stays the same.

## Acceptance criteria
- [ ] The Profile button reads `Sign out (<username>)`, e.g. `Sign out (sam)`.
- [ ] The button's background is pink `#c2185b`, with the same white, bold text.
- [ ] The text "Log out" no longer appears anywhere in the app UI.
- [ ] Pressing the button still calls `signOut` and returns to the login screen.
- [ ] The red `#b00020` error text in `login.tsx` and `recipe.tsx` is unchanged.
- [ ] `scripts/check.sh` passes.

## Steps
1. `mobile/src/app/(tabs)/profile.tsx` line 124: change the text `Log out ({username})` to `Sign out ({username})`. Leave `onPress={signOut}` and the style names (`signOutButton`, `signOutButtonText`) as they are. They already say "sign out", so the code and the label will now match.
2. `mobile/src/app/(tabs)/profile.tsx` line 181: in `signOutButton`, change `backgroundColor: "#b00020"` to `backgroundColor: "#c2185b"`. Change nothing else in that style or in `signOutButtonText`.
   - Why this pink: it is a strong pink, and white text on it has a contrast of about 5.9:1, so the label stays easy to read (4.5:1 is the usual minimum). A pale pink would make the white text hard to read.
   - Why a plain value and not a shared constant: only this one button uses it. The file already writes colours inline like this (e.g. `#1a1a1a` for the Add button).

## Verify
- `grep -rn "Log out" mobile/src` returns nothing.
- `grep -n "b00020" "mobile/src/app/(tabs)/profile.tsx"` returns nothing; `grep -rn "b00020" mobile/src` still shows `login.tsx` and `recipe.tsx`.
- Run `scripts/screenshots.sh agent-runs/issue-9/screenshots profile` and check that the button in `profile` is pink, reads "Sign out (…)" in white, and still fits on one line.

## Risks
- Very low. One string and one colour change in one file. No tests or screenshot scripts look for the "Log out" text or the button colour (checked with grep).
- Red usually signals "this ends something"; pink is softer. That's Sam's call and was asked for directly.
- Capitals: the issue title says "Sign Out", but the other buttons capitalise only the first word, and the current label is "Log out". So the plan uses "Sign out". If Sam wants "Sign Out", change only that word.
- Shade: "pink" was not exact. If Sam wants a lighter or different pink, change only the hex value in step 2 (and keep the text readable).

## Not doing
- Changing the red error text colour (`#b00020`) in `login.tsx` and `recipe.tsx`. Those are error messages, not the button.
- Adding the pink to `mobile/src/constants/theme.ts` or making a shared colour constant.
- Renaming `signOut` or anything else in `mobile/src/context/auth.tsx`. It's already called `signOut`.
- Changing the comment "log out" in `auth.tsx` line 48. It's a code comment, not UI text.
- Changing AGENTS.md line 25 ("log out" in the Profile list). Sam can update the docs separately.
- Any change to the server, the Worker or the sign-out behaviour.

## Questions
- None
