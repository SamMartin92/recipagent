# Back symbol in the tab-switching button
Slug: issue-16
Source: issue #16
Implementer effort: low (likely; confirm once the questions are answered)
UI change: yes

## Goal
Issue #16 has only a title: "There should be a back symbol in the switching tabs button". It has no
body and no comments, and it is not clear which button is meant or what "back" should do. The plan
stays blocked until Sam answers the questions below.

## What exists today (for context)
- Web tab bar: `mobile/src/components/app-tabs.web.tsx`. A floating pill showing "foodbrɐin." plus
  text-only `Home` / `Profile` buttons (`TabButton`). It has no icons and no back control.
- Native tab bar: `mobile/src/components/app-tabs.tsx`. `NativeTabs` with Home and Profile, each
  with an icon (`home.png`, `explore.png`).
- Recipe screen: a Stack screen *outside* the tabs, so the tab bar is hidden there. Its header back
  button is set in `mobile/src/app/_layout.tsx` (`recipeBackTitle`, issue #13). On web it shows only
  an arrow with no label.
- `mobile/src/app/(tabs)/random.tsx` exists but neither tab bar links to it. It is not related to
  this issue.

## Acceptance criteria
- [ ] To be written after the questions are answered.

## Steps
(Left empty on purpose. The planner was blocked, see Questions.)

## Verify
- Screenshots will probably be `ingredients`, `profile` and maybe `recipe`, depending on the answer.

## Risks
- Any tab-bar change must be made in both `app-tabs.tsx` and `app-tabs.web.tsx`.

## Not doing
- Wiring up or removing the unused `random.tsx` tab.

## Questions
1. Which button do you mean by "the switching tabs button"?
   a) the Home/Profile pills in the **web** tab bar (`app-tabs.web.tsx`)
   b) the **native** tab bar on Android (`app-tabs.tsx`)
   c) the **header back button on the Recipe screen** (from #13). On web it currently shows only an
      arrow with no "Home"/"Profile" label.
2. What should the "back symbol" be and do?
   - an arrow icon (e.g. ‹ or ←) next to the existing label, purely visual, or
   - a new button that goes back to the previous screen (`router.back()`), or
   - on the Recipe screen's web header, a label shown next to the arrow (e.g. "‹ Home")?
3. Which platforms should change: web only, Android only, or both?
