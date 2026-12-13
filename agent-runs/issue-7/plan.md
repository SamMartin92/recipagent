# Rename "Log out" button to "Sign out"
Slug: issue-7
Source: issue #7
Implementer effort: low
UI change: yes

## Goal
On the Profile tab, the red button currently reads "Log out (<username>)". Change its label to
"Sign out (<username>)" so it matches the code's own naming (`signOut`, `signIn`).

## Acceptance criteria
- [ ] The Profile button reads `Sign out (<username>)`; the username in brackets stays.
- [ ] Pressing it still calls `signOut` and returns to the login screen (no behaviour change).
- [ ] No "Log out" text is left in the UI (`grep -rni "log out" mobile/src` finds nothing).
- [ ] AGENTS.md Profile list says "sign out" instead of "log out".

## Steps
1. `mobile/src/app/(tabs)/profile.tsx` line 124: change the text `Log out ({username})` to
   `Sign out ({username})`. Only the label changes. The style names (`signOutButton`,
   `signOutButtonText`) and the `onPress={signOut}` handler already use "sign out", so leave them.
2. `AGENTS.md` line 25 (Profile bullet list): change `- log out` to `- sign out`, so the docs
   match the UI. Leave line 49 ("it logs out automatically"): that describes behaviour, not
   the button.

## Verify
- `scripts/check.sh` passes.
- `grep -rni "log out" mobile/src` returns nothing.
- Screenshot: `scripts/screenshots.sh agent-runs/issue-7/screenshots profile`. Check that the
  button at the bottom of the Profile screen reads "Sign out (<mock username>)" and still fits
  on one line in the red button.

## Risks
- Casing: the issue title says "Sign Out" (title case), but the rest of the app uses sentence
  case ("Log out", button labels elsewhere), so this plan uses "Sign out". Sam can override this
  in review if title case was intended.
- `scripts/screenshots/capture.mjs` doesn't select on the "Log out" text (checked), so the
  screenshot script shouldn't break.
- Not a native/icon/app.json change, so Android only needs `eas update`, not a new build.
  Agents don't deploy.

## Not doing
- Renaming the login screen, `signIn`/`signOut` functions, or the auth context.
- Restyling the button or adding a confirm dialog.

## Questions
- None
