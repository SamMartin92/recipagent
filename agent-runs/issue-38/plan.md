# Limit the login form's width on wide screens
Slug: issue-38
Source: issue #38
Implementer effort: low
UI change: yes

## Goal
On a PC the username and password inputs stretch across the whole window. Cap the login form's width and centre it, without changing how it looks on phones.

## Acceptance criteria
- [ ] In a 1280px wide window, both inputs and the Continue button are 400px wide, and the form is centred horizontally.
- [ ] The title, subtitle and error text line up with the left edge of the inputs.
- [ ] On phones (up to 440px wide) the login screen looks the same as before: full width with 24px side margins.

## Steps
1. `mobile/src/app/login.tsx`: in `StyleSheet.create`, extend the `content` style. Keep `flex: 1`, `justifyContent: "center"` and `paddingHorizontal: 24`, and add:
   - `width: "100%"`: fill the screen when it's narrower than the cap.
   - `maxWidth: 448`: stop growing on wide screens. This includes the 24px padding on each side, so the inputs end up 400px wide.
   - `alignSelf: "center"`: centre the capped form in the window.

   Add a short comment above `content` saying why: `// maxWidth stops the form stretching on wide screens; phones are narrower, so they're unaffected.`

   The cap goes on the container, not on `input`, so the title, inputs and button stay the same width and aligned. No JSX changes.

## Verify
- `scripts/check.sh`.
- Phone: `scripts/screenshots.sh agent-runs/issue-38/screenshots login`. The form fills the width with 24px margins.
- PC: `VIEWPORT=1280x800 scripts/screenshots.sh agent-runs/issue-38/screenshots/wide login`. The form is a centred 400px column. It uses a separate folder because both runs save `login.png`.

## Risks
- Low: one style on one screen. Leaving out `width: "100%"` would make the form shrink to fit its content, because `alignSelf: "center"` turns off the default stretching.
- No product rules are touched.

## Not doing
- Limiting the width of other screens (Ingredients, Profile, My Tastes, recipe). The issue is only about the username and password inputs.
- Adding the missing gap between the two inputs, or removing the unused `passwordInput` style.
- Removing the `console.log("auth:", { token, loading })` in `_layout.tsx`, which prints the session token to the console. Worth its own issue.

## Questions
None
