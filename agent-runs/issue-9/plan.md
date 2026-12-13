# Rename "Log out" button to "Sign out"
Slug: issue-9
Source: issue #9
Implementer effort: low
UI change: yes

## Goal
On the Profile screen, the red button at the bottom reads "Log out (<username>)". Change its label to "Sign out (<username>)". Only the visible text changes, not what the button does.

## Acceptance criteria
- [ ] The Profile button reads `Sign out (<username>)`, e.g. `Sign out (sam)`.
- [ ] The text "Log out" no longer appears anywhere in the app UI.
- [ ] Pressing the button still calls `signOut` and returns to the login screen.
- [ ] `scripts/check.sh` passes.

## Steps
1. `mobile/src/app/(tabs)/profile.tsx` line 124: change the text `Log out ({username})` to `Sign out ({username})`. Leave `onPress={signOut}` and the style names (`signOutButton`, `signOutButtonText`) as they are. They already say "sign out", so the code and the label will now match.

## Verify
- `grep -rn "Log out" mobile/src` returns nothing.
- Run `scripts/screenshots.sh agent-runs/issue-9/screenshots profile` and check that the button in `profile` reads "Sign out (…)" and still fits on one line, with the same red style.

## Risks
- Very low. Only one string changes. No tests or screenshot scripts look for the "Log out" text (checked with grep).
- Capitals: the issue title says "Sign Out", but the other buttons in the app capitalise only the first word, and the current label is "Log out". So the plan uses "Sign out". If Sam wants "Sign Out", change only that word.

## Not doing
- Renaming `signOut` or anything else in `mobile/src/context/auth.tsx`. It's already called `signOut`.
- Changing the comment "log out" in `auth.tsx` line 48. It's a code comment, not UI text.
- Changing AGENTS.md line 25 ("log out" in the Profile list). Sam can update the docs separately if they want them to say "sign out".
- Any change to the server, the Worker or the logout behaviour.

## Questions
- None
