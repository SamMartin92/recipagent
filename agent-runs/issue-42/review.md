# Review: issue-42
Verdict: FAIL
Hand to Sam
Round: 2

**Do not merge this branch.** The feature is not implemented: the diff holds only `agent-runs/` files. The workflow adds "Closes #42" to the PR even on a FAIL, so merging would close the issue without the feature.

**Next step for Sam:** on `agent/issue-42`, run `cd proxy && npm install eventsource-parser`, commit `proxy/package.json` and `proxy/package-lock.json`, push, then comment `/go`.

## Acceptance criteria
- [ ] A chat reply grows on screen as it is written: not implemented, no app or Worker code in `git diff main...agent/issue-42`.
- [ ] Leave mid-reply and return: not implemented, `mobile/src/context/chats.tsx` does not exist.
- [ ] A favourite shows the same chat and "★ Saved": not implemented, there are no chat sessions.
- [ ] A broken stream keeps the partial text and shows an error: not implemented.
- [ ] Scrolling up is not pulled back down: not implemented.
- [ ] Logging out stops replies and clears chats: not implemented.
- [ ] `/chat` without `stream: true` returns `{ message }`: not met as a deliverable. `proxy/` is unchanged, so today's behaviour remains, but the planned test (step 3d) is missing.

## Findings (most serious first)
1. [blocker] `proxy/package.json`: plan step 1 is still not done, `eventsource-parser` is not listed. `scripts/agent.sh` does not allow `npm install`, so another headless run would be expected to stop here too. Fix: Sam runs the install (see "Next step for Sam").
2. [blocker] `agent-runs/issue-42/plan.md`: steps 2-11 are not started (Worker streaming and tests, app streaming, mock, types, `ChatsProvider`, recipe screen, screenshot script, `AGENTS.md`). Fix: implement them once step 1 is in place.

## Checklist
- Product rules: n/a, no app or Worker code changed.
- Security: pass, no secrets, `.env`, `.dev.vars` or `*.db` files among the changed files. Worker and server items are n/a.
- Mobile: n/a.
- General: only task files changed, with the reason logged. No checks or tests changed. `AGENTS.md` unchanged.

## Checks
- `scripts/check.sh`: pass (on unchanged app and Worker code, so it says nothing about the feature)
- Screenshots: n/a, no UI code changed and none were saved
