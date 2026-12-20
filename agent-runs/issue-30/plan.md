# "My Tastes": rename Likes and dislikes, move it to its own screen
Slug: issue-30
Source: issue #30
Implementer effort: high (touches the LLM prompts)
UI change: yes

## Goal
On Profile, swap the "Likes and dislikes" text box for a "My Tastes" button. It opens a new screen on top of the stack holding the text box, with the placeholder "Add your tastes here. e.g. …". The Worker prompts say "tastes" instead of "likes and dislikes".

## Acceptance criteria
- [ ] Profile no longer shows the text box. In the same place there's a "My Tastes" button that pushes a new `tastes` screen.
- [ ] The `tastes` screen has the header title "My Tastes", a back button "< Profile", and a multiline input (max 500, with the `n/500` counter underneath).
- [ ] Placeholder reads exactly: `Add your tastes here. e.g. Don't like spicy food. Avoid processed ingredients.`
- [ ] Edits still save through `ProfileProvider` (same `notes` field, same 1s debounce). Going back to Profile and opening the screen again shows the saved text.
- [ ] The words "likes and dislikes" no longer appear in the three prompts or in `profileLines`. They now refer to "tastes" (`Tastes: …`).
- [ ] The data field stays `notes`. No change to the server, the DB or `mobile/src/api/`.

## Steps
1. `mobile/src/app/tastes.tsx` (new): a `TastesScreen` default export. Read `profile`/`setProfile` with `useProfile()`. Move `setNotes`, the `TextInput` (same props, new placeholder) and the counter here from `profile.tsx`. Wrap it in `SafeAreaView` (`edges={["bottom"]}`, because the stack header already covers the top) and a `ScrollView` with `keyboardShouldPersistTaps="handled"`. Copy only the styles it needs (`screen`, `content`, `input`, `notes`, plus a `counter` style that replaces the inline `{ fontSize: 12, … }`). Add a one-line hint above the input: "Foods you love or avoid. Suggestions and recipes take these into account."
2. `mobile/src/app/_layout.tsx`: inside `<Stack.Protected guard={!!token}>`, add `<Stack.Screen name="tastes" options={{ title: 'My Tastes', headerBackTitle: 'Profile', headerLeft: () => <RecipeBackButton label="Profile" /> }} />`. Why: without this the back label would read "(tabs)" (see the comment on `recipeBackTitle`). Reusing `RecipeBackButton` keeps the "<" the same on every platform. Don't rename it; put that under Not doing.
3. `mobile/src/app/(tabs)/profile.tsx`: replace the "Likes and dislikes" block (lines ~107–119) with a `Pressable` that calls `router.push("/tastes")`. Give it `accessibilityRole="button"`, and inside it a row with `<Text style={styles.heading}>My Tastes</Text>` and a `›` on the right (new style `tastesButton`: `flexDirection: "row"`, `justifyContent: "space-between"`, `alignItems: "center"`, bottom border `#eeeeee`, `paddingBottom: 8`). Delete `setNotes` and the `notes` style, which are now unused. `router` is already imported.
4. `proxy/src/index.ts`:
   - In `SUGGEST_PROMPT`, `RECIPE_PROMPT` and `CHAT_PROMPT`, change "consider their likes and dislikes" to "consider their tastes (foods they like or avoid)".
   - In `profileLines`, change the label to `` `Tastes: ${...}` ``.
   - Change nothing else in the prompts.
5. `mobile/src/types/profile.ts`: change the comment to `// free-text tastes (likes and dislikes)`.
6. `scripts/screenshots/capture.mjs`: add a `tastes` entry after `profile`. Its reach step clicks `page.getByText("My Tastes").first()`, then waits for `page.getByPlaceholder("Add your tastes here", { exact: false })`. The placeholder attribute is there even when the mock notes fill the box.
7. `AGENTS.md`:
   - Add `tastes` to the screenshot screen list.
   - Under Profile, change "free-text likes/dislikes (max 500 chars)" to "My Tastes: free text on its own screen, opened from Profile (max 500 chars)".
   - Under Screens, add `tastes.tsx`.
   - In the `_layout.tsx` line, change "logged in shows `(tabs)` and `recipe`" to "…`(tabs)`, `recipe` and `tastes`".

## Verify
- `scripts/check.sh`.
- `scripts/screenshots.sh agent-runs/issue-30/screenshots profile tastes`:
  - profile: the "My Tastes ›" row is where the text box used to be, and there's no text box.
  - tastes: the header says "My Tastes" with "< Profile", and the mock notes text and `n/500` counter are showing.
- `grep -ri "likes and dislikes" proxy/src mobile/src` returns no matches.
- By hand (web, mock): type in Tastes, go back, reopen it, and the text is still there.

## Risks
- Prompt wording change (product rule: recipes stay strict). Only the likes/dislikes phrase changes, so the strict-ingredient lines must stay word-for-word.
- The live Worker keeps the old wording until Sam runs `npx wrangler deploy`. Agents don't deploy.
- On native, the new screen gets the default stack animation. Fine, because the issue asks for "on top of stack".

## Not doing
- Renaming the `notes` field in the types, server or DB.
- Renaming `RecipeBackButton` to something generic.
- Showing a preview of the tastes text on the Profile button.
- Restyling the other Profile sections.

## Questions
- None blocking. Assumptions:
  - "<current text>" in the issue means the current placeholder example ("Don't like spicy food. Avoid processed ingredients.").
  - The button lives where the text box was (between Diet and Log out).
