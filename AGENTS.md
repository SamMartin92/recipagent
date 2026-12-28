# foodbrɐin. (repo: recipagent)

Personal LLM recipe app. I pick the ingredients I have, the app suggests 3 dishes, I tap one to get the full recipe, then I can chat about it, save favourites, and keep a profile.

Building this app is also a learning exercise so explain changes step by step and say *why* a chnge was made, especially when there is some built in Typescript or React fucntionality unitlised. Go slowly; one change at a time.

## Naming and style
- The app is called **foodbrɐin.** (upside-down "a", lowercase, with a full stop). Slug, scheme and package use `foodbrain`.
- Never use the word "pantry" anywhere: in code, UI text, comments or docs.

## Product rules
- **Suggestions (`/suggest`)**: always exactly 3, in this order:
  1. best match for my profile
  2. a slightly weaker match
  3. a wildcard that ignores preferences

  The order is **not** labelled or highlighted in the UI. No chatty opener ("Great ingredients!…").
- **Recipes are strict**: use ONLY the selected ingredients plus my basics (default Oil, Salt, Pepper, editable in Profile). The idea is "what do I have, what can I make".
- **Chat is not strict**: it can suggest extras ("if you have chilli flakes…"). Chat replies appear as messages under the recipe; they never replace the recipe on screen.
- **Profile**:
  - basics (chips)
  - diets (multi-select: Vegetarian, Vegan, Pescatarian, Gluten-free)
  - My Tastes: free text on its own screen, opened from Profile (max 500 chars)
  - favourites list
  - log out
- Possible later options: amount of chopping, number of pots/pans.

## Architecture
```
phone / web app (mobile/)
   ├── Worker (proxy/) ── checks session with server ──> Anthropic API
   └── PC server (server/) via Tailscale Funnel ──> SQLite
```

## Code style
- Every function has a single purpose you can state in one short sentence (e.g. "routes a request", "checks a password"). If you need "and" to describe it, split the parts into helpers.
- Branches are fine if they all serve that purpose (e.g. a router dispatching to handlers).
- Give helpers clear names that say what they do, so the calling function reads like a summary.
- Code should be understandable to a human reading it top to bottom: no clever one-liners, comments only where the *why* isn't obvious.

### mobile/ (Expo SDK 58, React Native, TypeScript, Expo Router)
- **Screens** in `src/app/`:
  - `_layout.tsx`: ThemeProvider → AnimatedSplashOverlay → AuthProvider → ProfileProvider → ChatsProvider → RootNavigator. Uses `Stack.Protected` guards: logged out shows only `login`; a just-created account shows only `setup/basics` and `setup/diet` until set-up is finished or skipped; otherwise logged in shows `(tabs)`, `recipe`, `favourites` and `tastes`.
  - `(tabs)/index.tsx`: Ingredients.
  - `(tabs)/profile.tsx`: Profile.
  - `favourites.tsx`: the saved recipes list, pushed from Profile.
  - `tastes.tsx`: the My Tastes text box, pushed from Profile.
  - `recipe.tsx`: params `suggestion`, `ingredients` or `favouriteId`.
  - `login.tsx`: username + password (min 6). Logging in with a new username creates the account.
  - `setup/basics.tsx`, `setup/diet.tsx`: optional set-up for a new account (basics, then diet), both skippable.
- **Context**:
  - `src/context/auth.tsx`: token, username, `signIn`, `signOut`, `needsSetup`, `finishSetup`. On any 401 it logs out automatically via `setOnUnauthorized`.
  - `src/context/profile.tsx`: loads the profile per token and saves it with a 1s debounce.
  - `src/context/chats.tsx`: each open recipe and its chat, kept in memory so replies continue when the recipe screen closes. Cleared, and replies stopped, on log out.
- **API**:
  - `src/api/server.ts`: the PC server (profile, ingredients, favourites, login). Uses the `request<T>()` helper.
  - `src/api/recipes.ts`: the Worker (`getSuggestions`, `getRecipe`, `sendChat`), sent with `Authorization: Bearer <token>`.
- **Lib**:
  - `src/lib/storage.ts`: SecureStore on phones, localStorage on web.
  - `src/lib/notify.ts`: `notify()` uses `window.alert` on web and `Alert.alert` on phones.
- **Types**: `src/types/` (`Profile`, `DEFAULT_PROFILE`, `Suggestion`, `Recipe`, `ChatMessage`).
- **Platform-specific files**: `app-tabs.tsx` (native tabs) and `app-tabs.web.tsx` (web tabs). Keep both in sync when adding or renaming tabs.
- **Env** (`mobile/.env`, git-ignored): `EXPO_PUBLIC_PROXY_URL`, `EXPO_PUBLIC_SERVER_URL`. These values are public; never put secrets in them.
- **Mock mode** (`EXPO_PUBLIC_MOCK=1`): every function in `src/api/` returns fixed sample data from `src/api/mock.ts` and never calls the network. Set it on the command line only, never in `.env`. When you add or change an API function, add its mock branch too.
- **Screenshots**: `scripts/screenshots.sh <out-dir> [screen...]` builds the web app in mock mode and saves iPhone-size PNGs with Playwright (headless; works on a Mac and in GitHub Actions). Name only the screens a change affects: `login`, `ingredients`, `suggestions`, `recipe`, `recipe-chat`, `recipe-chat-resumed`, `profile`, `favourites`, `tastes`, `setup-basics`, `setup-diet`, `setup-done`. With no names it saves all of them. A new screen or tab needs a new entry in `scripts/screenshots/capture.mjs`.
- **Icons**:
  - `assets/images/` holds icon, android-icon-foreground, android-icon-monochrome, splash-icon and favicon.
  - `public/apple-touch-icon.png` is for iPhone "Add to Home Screen".
  - Logo is black on white: f + brain + round full stop. The master is `foodbrain-logo.svg`.

### proxy/ (Cloudflare Worker)
- `src/index.ts` handles `POST /suggest`, `/recipe` and `/chat`.
- Model is `claude-haiku-4-5`. Suggest and recipe use forced tool use to get structured JSON; chat returns `{ message }`, or with `stream: true` the reply as streamed plain text.
- **Auth**: each request checks `Authorization` against `${SERVER_URL}/me/check`. It fails closed: if the server is unreachable, the answer is 401.
- **CORS**: answer `OPTIONS` first with 204. Wrap EVERY response, including errors, in `withCors()`.
- **Config**:
  - `SERVER_URL` is in wrangler `vars`.
  - `ANTHROPIC_API_KEY` is a `wrangler secret` (key scoped to the foodbrain workspace).
  - Local dev reads `.dev.vars` (git-ignored, must be a file, not a folder).
- A spend limit is set on the Anthropic account.

### server/ (Hono + node:sqlite, runs on my Windows PC)
- **Database**: `src/db.ts`, a `DatabaseSync` at `process.env.DB_PATH ?? "foodbrain.db"`. Tables: users, sessions, profiles, ingredients, favourites.
- **Passwords**: `src/passwords.ts` uses scrypt with a random salt, stored as `salt:hash`, checked with `timingSafeEqual`.
- **Routes**:
  - `POST /login`: creates the user if new, otherwise checks the password. Username 2–30 characters, password 6–100.
  - `/me/*` routes need a Bearer session token: `check`, `profile` (GET/PUT), `ingredients` (GET/POST, `used`), and `favourites` (list, get, add, delete).
  - Every query filters by `user_id`.
- **Hosting**:
  - Runs as an NSSM Windows service.
  - Exposed with Tailscale Funnel.
  - Daily backup: `scripts/backup.mjs` does `VACUUM INTO`, keeps 14 copies, and runs from Task Scheduler (`Register-ScheduledTask`).

## Deploying
- **Worker**: `cd proxy && npx wrangler deploy`. The live Worker only changes after a deploy.
- **Web app** (Cloudflare Pages; iPhone uses Add to Home Screen):
  ```
  cd mobile
  npx expo export --platform web
  npx wrangler pages deploy dist
  ```
  Only deploy `dist`, never the repo folder. Never deploy a build made with `EXPO_PUBLIC_MOCK=1`.
- **Android**: EAS.
  - Full build: `eas build -p android --profile preview` (APK, channel `preview`).
  - JS-only change: `eas update --channel preview`.
  - Icon, splash, `app.json` or native package changes need a new build, not an update.
- **Server**: pull on the PC, then restart the NSSM service.

## Rules
- Install packages with `npx expo install <pkg>` in `mobile/`, never plain `npm install <pkg>`. Fix mismatches with `npx expo install --fix`.
- **Never run `npm audit fix --force`.** It breaks Expo/Metro. `mobile/.npmrc` has `legacy-peer-deps=true`.
- Don't upgrade the Expo SDK unless Expo Go requires it.
- Never put API keys or secrets in `mobile/`. Never commit `.env`, `.dev.vars` or `*.db`. A key that was ever pushed counts as leaked: rotate it.
- Database code lives in `server/src/db.ts`. Mock the LLM in tests; never call the real API in tests.
- PowerShell on the PC: use `Register-ScheduledTask`, not `schtasks` (quoting issues).

## Status and next steps
**Done**:
- accounts with passwords
- profile, ingredients, suggestions, recipe, chat, favourites
- Worker auth
- web app live on Pages
- Android APK built and working
- logo and icons


## Agent workflow
- Stages: plan → (Sam approves) → implement → review → PR. Max 2 review rounds, then hand to Sam.
- Instructions for each stage: `docs/agents/<stage>.md`
- Each task's files: `agent-runs/<slug>/` (plan.md, review.md, log.md, screenshots/)
- Run checks with `scripts/check.sh` before committing.
- For UI changes, run `scripts/screenshots.sh agent-runs/<slug>/screenshots <screens>` and look at the images.
- Agents never push to `main`, never deploy, never touch secrets.
