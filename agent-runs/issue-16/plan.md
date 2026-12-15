# Back symbol in the tab-switching button
Slug: issue-16
Source: issue #16
Implementer effort: low
UI change: yes

## Goal
Issue #16: "There should be a back symbol in the switching tabs button". Sam's notes (feedback.md): option C, a "<" symbol, on both web and Android. So the Recipe screen header back button shows "< Home" (or "< Profile").

## Acceptance criteria
- [ ] The Recipe screen header shows "< Home" (or "< Profile" when opened from a favourite) on web and Android.
- [ ] Tapping it goes back (`router.back()`).

## Steps
1. In `mobile/src/app/_layout.tsx`, add a `RecipeBackButton` component (Pressable + Text "< label") and use it as `headerLeft` for the `recipe` screen, label from `recipeBackTitle`.

## Verify
- `scripts/check.sh`; screenshot `recipe`.

## Risks
- A custom `headerLeft` replaces the native back arrow; swipe-back still works.

## Not doing
- Tab bars (`app-tabs*.tsx`) and `random.tsx`.

## Questions
None. Answered by Sam in feedback.md.
