# Review: issue-42
Verdict: FAIL
Round: 1

**Do not merge this branch as it is.** It contains only `agent-runs/` files, so merging a PR with "Closes #42" would close the issue without the feature.

## Acceptance criteria
- [ ] Reply grows on screen as it is written: not implemented. `git diff main...agent/issue-42 --stat` shows only `feedback.md`, `log.md` and `plan.md`.
- [ ] Leave mid-reply and return: not implemented (no `mobile/src/context/chats.tsx`).
- [ ] Favourite shows the same chat and "★ Saved": not implemented (chat sessions do not exist).
- [ ] Broken stream keeps partial text and shows an error: not implemented.
- [ ] Scrolling up is not pulled back down: not implemented.
- [ ] Logging out stops replies and clears chats: not implemented.
- [ ] `/chat` without `stream: true` returns `{ message }`: unmet as a deliverable. `proxy/` is unchanged, so today's behaviour remains, but the planned test (step 3d) was not added.

## Findings (most serious first)
1. [blocker] `proxy/package.json`: step 1 was not done, so `eventsource-parser` is in no tracked `package.json`. The root install mentioned in `feedback.md` is not in the repo. `scripts/agent.sh` does not allow `npm install`, so another headless round will stop at the same place. Fix (Sam): on `agent/issue-42`, run `cd proxy && npm install eventsource-parser`, commit `proxy/package.json` and `proxy/package-lock.json`, push, then comment `/go`.
2. [blocker] `agent-runs/issue-42/plan.md`: steps 2-11 were not started (Worker streaming and tests, app streaming, mock, types, `ChatsProvider`, recipe screen, screenshot script, `AGENTS.md`). Fix: implement them once step 1 is in place.

## Checklist
- Product rules: n/a, no app or Worker code changed.
- Security: pass, no secrets, `.env`, `.dev.vars` or `*.db` files in the diff. The Worker and server items are n/a.
- Mobile: n/a.
- General: only planned task files changed, with the reason logged. No checks or tests changed. `AGENTS.md` unchanged. The `plan.md` edits match `feedback.md`.

## Checks
- `scripts/check.sh`: pass (typecheck mobile, proxy and server; lint mobile; 14 proxy tests; web build)
- Screenshots: n/a, no UI code changed and none were saved
