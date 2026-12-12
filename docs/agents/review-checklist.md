# Review checklist

Mark each item n/a if the diff doesn't touch that area.

## Product rules
- [ ] Suggestions: exactly 3, ordered best → weaker → wildcard, with the order not labelled in the UI.
- [ ] Recipe prompts use ONLY the selected ingredients plus the basics.
- [ ] Chat replies are added as messages and never replace the recipe.
- [ ] No chatty openers in prompts or UI. The word "pantry" appears nowhere.

## Security
- [ ] No secrets in `mobile/` or anywhere in the diff. No `.env`, `.dev.vars` or `*.db` files.
- [ ] Worker: every response goes through `withCors()`, `OPTIONS` is handled first, and auth runs before any LLM call.
- [ ] Server: every `/me/*` query filters by `user_id`.
- [ ] User input is validated before it reaches the database or the LLM.

## Mobile
- [ ] `app-tabs.tsx` and `app-tabs.web.tsx` change together.
- [ ] Works on web and native (uses `notify()` / `storage.ts`, or a `Platform.OS` check).
- [ ] Types match what the server/Worker actually send.
- [ ] `useEffect` dependencies are correct, with no fetch loops.
- [ ] Loading and error states are handled.
- [ ] Packages were added with `npx expo install`.

## General
- [ ] Follows the Code style section of `AGENTS.md`.
- [ ] Only files in the plan changed, or there's a stated reason.
- [ ] No checks or tests were skipped, deleted or weakened.
- [ ] Any change to `AGENTS.md` is listed in the log, and matches what Sam said.