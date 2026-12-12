# Mock mode and screenshot script
Slug: mock-mode-screenshots
Source: prompt
Implementer effort: medium
UI change: no

## Goal
`EXPO_PUBLIC_MOCK=1` makes the web app run with fixed sample data and no network. `scripts/screenshots.sh <out-dir> [screen...]` builds that, serves it and saves iPhone-size PNGs of only the named screens (all six if none are named), headless, on Mac and in GitHub Actions.

## Acceptance criteria
- [ ] With `EXPO_PUBLIC_MOCK=1`, no function in `mobile/src/api/` calls `fetch`.
- [ ] Without it, behaviour is unchanged (the real code path still runs).
- [ ] Known screens: `login`, `ingredients` (some selected), `suggestions`, `recipe`, `recipe-chat`, `profile`. `scripts/screenshots.sh out recipe profile` writes only those 2 PNGs; with no names it writes all 6. An unknown name fails with the list of valid names.
- [ ] It needs no `.env`, no running server and no Anthropic key.
- [ ] `AGENTS.md` and `docs/agents/implementer.md` describe it; the mock flag is never set for deploys.

## Steps
1. `mobile/src/api/mock.ts` (new): `export const MOCK = process.env.EXPO_PUBLIC_MOCK === "1"` plus fixed data: a login result, `Profile` (default basics, one diet, a note), ~8 `Ingredient`s, exactly 3 `Suggestion`s, one `Recipe`, one chat reply string, 2 `FavouriteSummary`s. Reuse the types from `@/types/` and `server.ts`, imported with `import type { … }` only (erased at build time), because `server.ts` imports `mock.ts` and a normal import back would be circular. Why: one place for sample data. Expo inlines `EXPO_PUBLIC_*` at build time, so the flag is fixed per build. Import types with import type { … }. server.ts imports MOCK from mock.ts, and mock.ts uses types from server.ts. A normal import in both directions creates a circular import.
2. `mobile/src/api/server.ts`: at the top of each exported function (`login`, `fetchProfile`, `saveProfile`, `fetchIngredients`, `addIngredient`, `markIngredientsUsed`, `fetchFavourites`, `fetchFavourite`, `addFavourite`, `deleteFavourite`) add `if (MOCK) return ...`. Keep it one line per function. Don't touch `request<T>()`.
3. `mobile/src/api/recipes.ts`: same guard in `getSuggestions`, `getRecipe`, `sendChat`.
4. `scripts/screenshots/package.json` + lockfile (new): a separate package whose only dependency is `playwright`. Add its `node_modules` to the root `.gitignore` if not already covered. Why separate: `mobile/` must only get packages through `npx expo install`, and Playwright is not an app dependency.
5. `scripts/screenshots/capture.mjs` (new): starts a `node:http` static server on a free port over the export folder (unknown paths fall back to `index.html`), launches headless Chromium with the iPhone 15 device descriptor, and walks the flow: login → type any username and a 6+ char password → ingredients → tap 3 ingredients → suggest → suggestions → tap first → recipe → type in chat, send → recipe-chat → Profile tab → profile. Only the requested screens are saved, and it stops after the last one requested. Each screen is a named function in a `SCREENS` list, so a new tab or screen is one new entry. Use `getByPlaceholder`/`getByText`/`getByRole`. Wait for text, never fixed sleeps. If a control can't be found without adding `testID`s to screens, stop and ask.
6. `scripts/screenshots.sh` (new, executable): `set -euo pipefail`; `cd` to repo root; takes `<out-dir>` (required, made absolute); runs `npm ci` in `scripts/screenshots` and `npx playwright install chromium` (add `--with-deps` when `CI` is set); runs `EXPO_PUBLIC_MOCK=1 npx expo export --platform web --output-dir <tmp>` in `mobile/`; runs `node capture.mjs <tmp> <out-dir> [screen...]`, passing the screen names through; removes the temp folder on exit (`trap`).
7. `docs/agents/implementer.md`: step 5 becomes: for a UI change run `scripts/screenshots.sh agent-runs/<slug>/screenshots <screens>`, naming only the screens and tabs the change affects (not all of them); fall back to the by-hand list only if it fails (say why).
8. `AGENTS.md`: add a short "Mock mode and screenshots" section under mobile/ and a line under Deploying: never deploy a build made with `EXPO_PUBLIC_MOCK=1`. Also update the line "Run checks with `scripts/check.sh`" area with the screenshot script.

## Verify
- `scripts/check.sh` passes (typecheck, lint, web build).
- `scripts/screenshots.sh /tmp/shots` from a clean checkout gives 6 non-blank PNGs at 393x852 CSS px. Open each. Suggestions shows 3 cards and no labels; recipe-chat shows the chat reply under the recipe.
- `scripts/screenshots.sh /tmp/shots2 profile` gives only `profile.png`; `... nope` fails with the valid names.
- Run it with the network off, or grep the exported bundle for the proxy URL, to confirm there is no network use.
- Run `npx expo export --platform web` without the flag and confirm the mock data is not used (e.g. real login path still in the code).

## Risks
- Static export of Expo Router may need the SPA fallback; if routes 404 on direct load, the fallback in step 5 covers it.
- Mock mode is a security concern if shipped: anyone could "log in" to a mock build. Hence the AGENTS.md deploy rule. It only affects the client, not the server.
- Web login uses localStorage; a fresh browser context per run keeps the login screen first.
- First Playwright run downloads Chromium (~150 MB); CI should cache `~/.cache/ms-playwright`.
- Touches no product rule: suggestions stay 3, in order, unlabelled.

## Not doing
- A GitHub Actions workflow file (the script only has to be runnable there).
- Android/iOS screenshots, visual diffing, or running mock mode on a phone.
- `testID`s or changes to screens.
- Making mock data editable (adding an ingredient won't persist).

## Questions
- None
