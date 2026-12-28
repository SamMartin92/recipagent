# Review: issue-42
Verdict: PASS
Round: 1

First review of the implemented feature. The two earlier rounds failed only because nothing had been built yet; both of those findings are now fixed.

## Acceptance criteria
"By code" means read in the source, not run against a real Worker, LLM or phone.
- [x] Reply grows as written, spinner only until first text: `mobile/src/api/recipes.ts:82` hands on each chunk, `mobile/src/context/chats.tsx:21` appends it, `mobile/src/app/recipe.tsx:186` hides the spinner. By code, with the mock stream.
- [x] Leave mid-reply and return: chats live in `ChatsProvider` above the navigator, the key is fixed at mount (`recipe.tsx:37`) and an existing session skips loading (`recipe.tsx:66`). `recipe-chat-resumed.png` shows both exchanges in full.
- [x] Favourite shows the same chat and "★ Saved": `keyForFavourite` (`chats.tsx:81`) finds the session by `savedId`. By code; no screenshot covers it.
- [x] Broken stream keeps partial text, shows error, can send again: the Worker errors the stream (`proxy/src/index.ts:384`, `:396`), the app appends the error (`chats.tsx:30`) and clears `sending` (`:109`). Tests cover the Worker stream rejecting, but not that the break reaches the app over real HTTP.
- [x] Scrolling up is not pulled back: `recipe.tsx:97`-`108`. By code; needs the hand check below.
- [x] Log out stops replies and clears chats: `chats.tsx:43`-`57`. By code (see finding 2 for a recipe still loading).
- [x] `/chat` without `stream: true` returns `{ message }`: `proxy/src/index.ts:333`-`340`, covered by a test.

## Findings (most serious first)
1. [minor] `mobile/src/app/recipe.tsx:123`: a late failure can replace a loaded recipe with the error screen. Tap a suggestion, leave while it is still loading, tap it again: two `getRecipe` calls run (a second LLM call). If the first succeeds and the second then fails, `setError` hides the recipe the session already holds. Fix: show the error screen only when `error && !recipe`.
2. [minor] `mobile/src/context/chats.tsx:72`: a recipe or favourite still loading at log out is added back to `sessions` after they are cleared, because `openSession` does not check who asked for it. It holds no chat and another user is unlikely to hit the same key. Fix: in the `.then` callbacks, skip `openSession` if the login has changed, for example by checking the login's abort signal captured before the request.

## Checklist
- Product rules: pass. Chat stays under the recipe, prompts are unchanged, no banned word in the diff.
- Security: pass. No secrets or ignored files in the diff. Auth still runs before any LLM call, and the streamed response goes through `withCors()`. Server items n/a.
- Mobile: pass, apart from the findings. Tabs n/a. `eventsource-parser` is a Worker package, installed in `proxy/`.
- General: pass. Changes match plan steps 1-11, no tests weakened, `AGENTS.md` changes are in the log and match the plan.

## Checks
- `scripts/check.sh`: pass (typechecks, lint, 18 proxy tests, web build)
- Screenshots: pass, the three saved images were looked at (not regenerated)

## For Sam, before merging and deploying
- Deploy the Worker **before** the app: the old Worker ignores `stream`, so the new app would show raw JSON.
- Check by hand on web and an Android phone: text appears gradually; leave and return mid-reply; open a saved recipe from Favourites; log out mid-reply.
- Also scroll up slowly mid-reply (finger or trackpad). A movement of less than 80px between two pieces of text still counts as "at the bottom", so it may snap back.
- Whether the Android build needs a new EAS build or only an update was not confirmed.
