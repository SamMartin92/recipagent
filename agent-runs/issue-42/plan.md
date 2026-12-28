# Stream chat replies, and keep them going when you change screen
Slug: issue-42
Source: issue #42
Implementer effort: medium
Sam's notes (2026-12-28): medium effort; do not use Haiku for agent work (the app's model stays `claude-haiku-4-5`).
UI change: yes

## Goal
Chat replies appear bit by bit as the LLM writes them. If you leave the recipe screen mid-reply, the reply carries on in the background, and reopening that recipe shows the same recipe and chat, still streaming or finished.

## Acceptance criteria
- [ ] A chat reply grows on screen as it is written. The spinner shows only until the first text arrives.
- [ ] Leave mid-reply, then tap the same suggestion or favourite: same recipe, same chat, no text lost, no second LLM call.
- [ ] A recipe saved from a suggestion and then opened from Favourites shows the same chat, and still shows "★ Saved".
- [ ] If the stream breaks, the partial text stays, an error message follows it, and you can send again.
- [ ] Scrolling up during a reply is not pulled back down.
- [ ] Logging out stops running replies and clears all chats.
- [ ] `/chat` without `stream: true` still returns `{ message }`, so installed Android builds keep working.

## Steps
Design: the Worker turns Anthropic's event stream into plain text, so the app only has to read text. Chats move from the recipe screen's `useState` (destroyed when the screen closes) into a context above the navigator (lives as long as the app).

1. `proxy/`: run `npm install eventsource-parser` and commit `package.json` and `package-lock.json`. (Sam noted it was run in the root; that install is not in the repo, so `proxy/` still needs it.) Why: network chunks can split an event in half, and this small library handles that. Check its README for the `eventsource-parser/stream` export.
2. `proxy/src/index.ts`:
   - Add `stream?: boolean` to `ChatRequest`. Split `callLLM` into `postToAnthropic(env, body): Promise<Response>` (fetch and `!ok` error) and `callLLM` (calls it, returns `.json()`).
   - In `handleChat`, build the LLM body once. If `body.stream === true`, return `streamChat(env, llmBody)`; otherwise keep today's code. Don't change the prompt.
   - `streamChat`: call `postToAnthropic` with `stream: true`, then return a `Response` of `body.pipeThrough(new TextDecoderStream()).pipeThrough(new EventSourceParserStream()).pipeThrough(replyTextStream()).pipeThrough(new TextEncoderStream())`. Headers: `Content-Type: text/plain; charset=utf-8`, `Cache-Control: no-cache, no-transform`, `X-Content-Type-Options: nosniff` (these discourage buffering). A type cast is fine if the stream types clash.
   - `replyTextStream()`: a `TransformStream`. Enqueue the text of `content_block_delta` events whose `delta.type` is `text_delta`; throw on an `error` event; note `message_stop`; ignore all other events (`ping`, unknown types). In `flush`, throw if there was no `message_stop` or no text, so a cut-off reply never looks complete.
   - `withCors` already passes a streaming body through. Leave it.
3. `proxy/test/index.spec.ts`: with mocked fetch, add tests: (a) streamed text is joined correctly when one event is split across two chunks, with the CORS header present and `stream: true` sent to Anthropic; (b) an `error` event makes `res.text()` reject; (c) a stream without `message_stop` rejects; (d) no `stream` flag returns `{ message }`.
4. `mobile/src/api/recipes.ts`: change `sendChat` to take `onText: (text: string) => void` and `signal: AbortSignal`, and return `Promise<void>`. Send `stream: true`. Use `import { fetch as streamingFetch } from "expo/fetch"` for this call only, because React Native's own fetch may not expose a readable body. Loop over `response.body.getReader()`, decoding with one `TextDecoder` and `{ stream: true }` so an emoji split across chunks survives. First check the Expo SDK 58 docs and installed types for `expo/fetch` and `TextDecoder`. Mock branch: call `mockChatStream(onText, signal)`.
5. `mobile/src/api/mock.ts`: add `mockChatStream`: send `MOCK_CHAT_REPLY` word by word, about 60 ms apart, stopping if aborted.
6. `mobile/src/types/recipe.ts`: add `RecipeSession = { recipe: Recipe; ingredients: string[]; savedId: number | null; messages: ChatMessage[]; sending: boolean }`.
7. `mobile/src/context/chats.tsx` (new), `ChatsProvider` and `useChats()`, in the style of `profile.tsx`:
   - State: `sessions: Record<string, RecipeSession>`. Clear it during render when `token` changes, as `profile.tsx` does.
   - One `AbortController` per login: created in a `[token]` effect, kept in a ref, aborted in the effect's cleanup.
   - `openSession(key, { recipe, ingredients, savedId })`: adds it only if the key is absent, so a slow duplicate load can't replace the recipe on screen.
   - `setSavedId(key, id)`.
   - `keyForFavourite(id)`: the key of a session with that `savedId`, else `favourite:<id>`.
   - `sendMessage(key, text)`: add the user message, set `sending`, call `sendChat` with the full history, and set `sending` false in `finally`. On error, append `Sorry, something went wrong: …` (after a blank line if there is partial text).
   - Helpers: `updateSession(key, change)` uses the updater form of `setState`, because many chunks can arrive between renders, and does nothing if the key is gone. `appendToReply(key, text)` extends the last assistant message, or adds one if the last message is the user's.
8. `mobile/src/app/_layout.tsx`: put `ChatsProvider` inside `ProfileProvider`, around `RootNavigator`.
9. `mobile/src/app/recipe.tsx`:
   - Fix the key at mount: `const [sessionKey] = useState(() => …)`. Favourites use `keyForFavourite(id)`. Suggestions use a `JSON.stringify` of the suggestion, ingredients, maxPots, oven, chopping, and the profile's basics and diets (a changed diet must give a new recipe).
   - Read `recipe`, `ingredients`, `savedId`, `messages`, `sending` from `sessions[sessionKey]`; remove their `useState`s. Keep `input` and `error` local.
   - The load effect returns early if the session exists; otherwise it loads as today and calls `openSession`.
   - `send()` checks and clears the input, then calls `sendMessage`. `toggleFavourite` uses `setSavedId`.
   - Show the spinner only when `sending` and the last message is the user's.
   - Scrolling: keep a `nearBottom` ref (starts true; true again on send), updated in `onScroll` (`scrollEventThrottle={16}`) when within 80px of the end. `onContentSizeChange` scrolls only if it is true, with `animated: !sending`, since overlapping animations stutter.
10. `scripts/screenshots/capture.mjs`: `recipe-chat` waits for the reply's last words ("works well."). After it, add `recipe-chat-resumed`: send a second message, wait for the second "Yes, you can", click "Back to Home", tap the omelette card, wait for the second "works well.".
11. `AGENTS.md` and the `scripts/screenshots.sh` comment: add the new screen name. In `AGENTS.md` also add `chats.tsx`, the provider order, and the streamed `/chat` response.

## Verify
- `scripts/check.sh`.
- `scripts/screenshots.sh agent-runs/issue-42/screenshots recipe recipe-chat recipe-chat-resumed`. The last must show the second question and its full reply, with the first exchange still above it.
- By hand, for Sam, on web and on an Android phone: text appears gradually; leave and return mid-reply; scroll up mid-reply; log out mid-reply.

## Risks
- Deploy the Worker **before** the app: the old Worker ignores `stream` and the app would show raw JSON.
- Mock mode doesn't test real streaming on phones, so the Android check matters. `expo/fetch` should need no new package, but confirm whether an EAS update is enough or a new build is needed.
- Tapping the same suggestion again now reopens the same recipe instead of writing a new one. Resuming the chat depends on this.
- Product rules kept: replies stay under the recipe and never replace it; the LLM is mocked in tests.

## Not doing
- Resuming after the app is closed, the web page is reloaded, or the phone cuts the connection in the background. That needs replies stored on a server.
- Streaming suggestions or recipes, a Stop button, markdown in chat, or saving chats with favourites.
- Removing the `console.log` in `_layout.tsx` that prints the session token. Worth its own issue.

## Questions
None. Assumption: "changes screen" means moving between screens inside the app.
