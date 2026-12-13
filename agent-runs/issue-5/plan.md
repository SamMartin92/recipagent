# Rename "Log out" button to "Sign out"
Slug: issue-5
Source: issue #5
Implementer effort: low
UI change: yes

## Goal
On the Profile tab, the red button at the bottom says "Log out (<username>)". Change its label to "Sign out (<username>)". The code already calls this action `signOut`, so after this change the label matches the code.

## Acceptance criteria
- [ ] The Profile button reads `Sign out (<username>)`, e.g. "Sign out (sam)" in mock mode.
- [ ] Tapping it still calls `signOut` and returns to the login screen.
- [ ] The words "Log out" no longer appear in any UI text.
- [ ] AGENTS.md's Profile list says "sign out" instead of "log out".

## Steps
1. `mobile/src/app/(tabs)/profile.tsx` (line 124): change `Log out ({username})` to `Sign out ({username})`. Change only the text. The style names `signOutButton` and `signOutButtonText` and the `onPress={signOut}` handler already use "sign out", so they stay as they are.
2. `AGENTS.md` (line 25, Profile list): change `- log out` to `- sign out` so the docs match the UI.

## Verify
- `scripts/check.sh` passes.
- `grep -rn "Log out" mobile/src` finds nothing.
- Screenshot: `scripts/screenshots.sh agent-runs/issue-5/screenshots profile`. Check that the bottom button reads "Sign out (…)" and that its size and colour haven't changed. The longer label can make the button a little wider, which is fine.

## Risks
- Very low: this is a text-only change. Product rule "Profile → log out" keeps its behaviour; only the wording changes.
- Casing: the issue title says "Sign Out", but other button labels in the app use sentence case (e.g. "Log out"). I chose "Sign out" to match them. If Sam wants title case, it's a one-word change.

## Not doing
- Renaming the comment in `mobile/src/context/auth.tsx:48` ("log out"). It's a code comment, not UI text, and the issue is about the button.
- Removing the username from the button label, or restyling the button.
- Changing `signOut` / auth logic.

## Questions
- None
