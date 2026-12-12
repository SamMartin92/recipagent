# Review: mock-mode-screenshots
Verdict: PASS
Round: 1

## Acceptance criteria
- [x] With `EXPO_PUBLIC_MOCK=1`, no function in `mobile/src/api/` calls `fetch`: all 10 functions in `server.ts` and all 3 in `recipes.ts` start with `if (MOCK) return ...`; `request<T>()` (the only fetch in server.ts) is untouched and only reached after the guard. No other `fetch(` in `mobile/src`.
- [x] Without it, behaviour is unchanged: a build without the flag has `MOCK` inlined as false, so the real path runs. Only change to real path is `async` on functions (see finding 1).
- [x] Known screens and selection: `scripts/screenshots.sh $S/all` wrote 6 PNGs (1179x1977 px = 393x659 CSS at 3x, iPhone 15 viewport); `recipe profile` wrote only those 2; `nope` exits 1 with "Unknown screen: nope. Valid screens: login, ingredients, suggestions, recipe, recipe-chat, profile".
- [x] Needs no `.env`, server or key: ran with none present.
- [x] `AGENTS.md` and `docs/agents/implementer.md` describe it; AGENTS.md says never deploy a mock build.

## Findings (most serious first)
1. [minor] `mobile/src/api/server.ts:48,58,63,80,89,102,107,112,118`: nine functions were changed from plain `function` to `async function` so `if (MOCK) return X` has the same Promise return type. The plan (step 2) says only "add one line per function", and the log's deviation list does not mention it. Fix: add a sentence to plan.md step 2 and to the log deviations saying why `async` was added.
2. [minor] `scripts/screenshots/capture.mjs:168`: plan says PNGs are 393x852 CSS px, but the Playwright `iPhone 15` descriptor gives a 393x659 viewport (PNG 1179x1977). Fix: either set `viewport: { width: 393, height: 852 }` after the spread or correct the plan to 393x659.
3. [minor] `mobile/src/api/mock.ts`: mock data is still bundled in normal (non-mock) builds (`mock-token` is present in the unflagged export), just never used. Harmless and expected from a build-time flag; no change required, but worth knowing.

## Checks
- scripts/check.sh (typecheck, lint, web build): pass
- `CI=1 scripts/screenshots.sh <dir>` (all 6): pass; suggestions.png shows exactly 3 cards with no labels; recipe-chat.png shows the chat reply under the recipe
- Single/two-screen run: pass
- Unknown screen name: pass (exit 1, lists valid names)
- Unflagged export builds; mock path not selected: pass
- Pantry word grep: pass
- node_modules of scripts/screenshots git-ignored (root .gitignore:41): pass
- No secrets/.env/*.db in diff: pass

Commit only `agent-runs/<slug>/review.md` and `log.md`, with the message `Review <slug>: <verdict>`. Never commit anything else.
