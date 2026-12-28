# "My Tastes": rename Likes and dislikes, move it to its own screen
Slug: issue-35
Source: issue #35 (body is the earlier issue-30 plan, updated here for the new Favourites screen from #28)
Implementer effort: high (touches the LLM prompts)
UI change: yes

## Goal
On Profile, swap the "Likes and dislikes" text box for a "My Tastes" button that pushes a new `tastes` stack screen holding the text box (placeholder "Add your tastes here. e.g. …"). The Worker prompts say "tastes" instead of "likes and dislikes".

## Acceptance criteria
- [ ] Profile has no text box. Between Diet and the Favourites button there is a "My Tastes ›" row that pushes `/tastes`.
- [ ] `tastes` screen: header title "My Tastes", back button "< Profile", multiline input (max 500) with an `n/500` counter underneath.
- [ ] Placeholder is exactly: `Add your tastes here. e.g. Don't like spicy food. Avoid processed ingredients.`
- [ ] Edits still save through `ProfileProvider` (same `notes` field, same 1s debounce). Going back and reopening shows the saved text.
- [ ] "likes and dislikes" no longer appears in the three prompts or `profileLines`, which now says `Tastes: …`.
- [ ] The data field stays `notes`. No change to the server, the DB or `mobile/src/api/`.

## Steps
1. `mobile/src/app/tastes.tsx` (new): default export `TastesScreen`. Get `profile`/`setProfile` from `useProfile()`. Move `setNotes`, the notes `TextInput` (same props, new placeholder) and the counter here from `profile.tsx`. Wrap them in `SafeAreaView` (`edges={["bottom"]}`, since the stack header covers the top) and a `ScrollView` with `keyboardShouldPersistTaps="handled"`. Above the input, add the hint "Foods you love or avoid. Suggestions and recipes take these into account." Copy only the styles it needs: `screen` (white, flex 1, **no** `WebTabBarInset` because this screen has no tab bar), `content`, `hint`, `input`, `notes`, and a new `counter` style in place of the inline `{ fontSize: 12, … }`.
2. `mobile/src/app/_layout.tsx`: inside `<Stack.Protected guard={!!token}>`, after `favourites`, add a `tastes` `Stack.Screen` built the same way as `favourites`: `title: 'My Tastes'`, `headerBackTitle: 'Profile'`, `headerLeft: () => <RecipeBackButton label="Profile" />`.
3. `mobile/src/app/(tabs)/profile.tsx`:
   - Replace the "Likes and dislikes" block (lines 96–108) with a `Pressable` (`accessibilityRole="button"`, `onPress={() => router.push("/tastes")}`, style `tastesButton`) that holds `<Text style={styles.heading}>My Tastes</Text>` and a `<Text>›</Text>`.
   - New style `tastesButton`: `flexDirection: "row"`, `justifyContent: "space-between"`, `alignItems: "center"`, `borderBottomWidth: 1`, `borderBottomColor: "#eeeeee"`, `paddingBottom: 8`.
   - Delete `setNotes` and the `notes` style, which are now unused. `router` is already imported.
4. `proxy/src/index.ts`:
   - Lines 89, 101, 110: change "consider their likes and dislikes" to "consider their tastes (foods they like or avoid)".
   - Line 200: change the label to `` `Tastes: ${notes.trim().slice(0, 500)}` ``.
   - Change nothing else in the prompts.
5. `mobile/src/types/profile.ts`: change the `notes` comment to `// free-text tastes (likes and dislikes), edited on My Tastes`.
6. `scripts/screenshots/capture.mjs`: add a `tastes` entry after `favourites`, modelled on it: `goto ${baseUrl}/profile`, click `page.getByText("My Tastes").first()`, then wait for `page.getByPlaceholder("Add your tastes here", { exact: false })`.
7. `AGENTS.md`:
   - In the Profile list, replace "free-text likes/dislikes (max 500 chars)" with "My Tastes: free text on its own screen, opened from Profile (max 500 chars)".
   - Under Screens, add "`tastes.tsx`: the My Tastes text box, pushed from Profile."
   - In the `_layout.tsx` line, change "`(tabs)`, `recipe` and `favourites`" to "`(tabs)`, `recipe`, `favourites` and `tastes`".
   - Add `tastes` to the screenshot screen list.

## Verify
- `scripts/check.sh`.
- `scripts/screenshots.sh agent-runs/issue-35/screenshots profile tastes`:
  - profile: the "My Tastes ›" row sits between Diet and Favourites, and there's no text box.
  - tastes: the header shows "My Tastes" and "< Profile", with the mock notes text and the `n/500` counter. There's no extra gap at the top.
- `grep -ri "likes and dislikes" proxy/src mobile/src/app` returns no matches. The types comment is allowed to match.
- By hand (web, mock): type in Tastes, go back, reopen, and the text is still there.

## Risks
- Prompt wording (product rule: recipes stay strict). Only the likes/dislikes phrase changes. The strict-ingredient lines must stay word-for-word.
- The live Worker keeps the old wording until Sam runs `npx wrangler deploy`. Agents don't deploy.
- If `WebTabBarInset` is copied into `tastes.tsx`, web gets an empty band under the header.

## Not doing
- Renaming `notes` in the types, server or DB.
- Renaming `RecipeBackButton` to something generic.
- Showing a preview of the tastes text on the Profile row.
- Restyling the Favourites button or other Profile sections to match the new row.

## Questions
- None blocking. Assumptions:
  - "<current text>" in the issue means the current placeholder example ("Don't like spicy food. Avoid processed ingredients.").
  - The row keeps the original issue-30 design (heading plus ›), not the black Favourites button style. Sam can ask to switch it.
