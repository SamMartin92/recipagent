# Favourites on their own screen
Slug: issue-28
Source: issue #28
Implementer effort: medium
UI change: yes

## Goal
Move the favourites list off the Profile screen and onto a new Favourites screen. Profile gets a "Favourites" button just above "Log out". The button pushes the new screen on top of Profile. Tapping a favourite opens the recipe, and going back returns to the screen you came from.

## Acceptance criteria
- [ ] Profile no longer shows the favourites list or its heading; it shows a "Favourites" button directly above the Log out button.
- [ ] Tapping the button pushes a new stack screen titled "Favourites" on top of Profile. There's no new bottom tab, so `app-tabs*.tsx` stay unchanged.
- [ ] The Favourites screen lists saved recipes (title + minutes). When there are none it shows "Save a recipe to see it here."
- [ ] Tapping a favourite opens `/recipe` with `favouriteId`. That recipe's back button reads "< Favourites" and returns to the Favourites screen.
- [ ] The Favourites screen's back button reads "< Profile" and returns to Profile.
- [ ] The list reloads every time the screen is shown, so unsaving a recipe and going back removes it.
- [ ] Mock mode works: the two `MOCK_FAVOURITES` appear.

## Steps
1. `mobile/src/app/favourites.tsx` (new): a `FavouritesScreen`.
   - Move these over from `profile.tsx`: the `favourites` state, the `useFocusEffect` + `fetchFavourites` load, the list/empty-state JSX, and the `favourite`, `favouriteTitle`, `favouriteMeta` and `hint` styles.
   - Wrap the list in a `ScrollView` with `paddingHorizontal: 16` on a white background.
   - Use no `SafeAreaView`: the Stack header already handles the top inset.
   - The file sits at the root of `app/`, not in `(tabs)/`, so Expo Router treats it as a stack screen like `recipe.tsx`, which is what "stacked on top" asks for.
2. `mobile/src/app/(tabs)/profile.tsx`:
   - Delete the favourites heading, the list, the state, the `useFocusEffect`, and the imports that are no longer used (`useCallback`, `useFocusEffect`, `fetchFavourites`, `FavouriteSummary`, and `token` from `useAuth`).
   - Keep `router`.
   - Just above the Log out `Pressable`, add a `Pressable` labelled "Favourites" that calls `router.push("/favourites")`. Give it a neutral dark style similar to `addButton` (`#1a1a1a`, white text, same padding and shape as `signOutButton`).
   - Reduce the Log out button's top margin so the two buttons sit together (e.g. `marginTop: 12`).
   - Delete the favourite styles that are no longer used.
3. `mobile/src/app/_layout.tsx`:
   - Inside the logged-in `Stack.Protected`, add `<Stack.Screen name="favourites" options={{ title: 'Favourites', headerBackTitle: 'Profile', headerLeft: () => <RecipeBackButton label="Profile" /> }} />`. The existing button is already generic: it calls `router.back()`.
   - In `recipeBackTitle`, return `'Favourites'` (not `'Profile'`) when `favouriteId` is set, and update the comment above it.
4. `scripts/screenshots/capture.mjs`: add a `favourites` entry after `profile`. It clicks `page.getByText("Favourites", { exact: true })` and waits for `page.getByText("Chickpea Shakshuka")`.
5. `AGENTS.md`:
   - Under Screens, add `favourites.tsx`: the saved recipes list, pushed from Profile.
   - In the Screenshots list, add `favourites`.
   - Update `_layout.tsx` to say "logged in shows `(tabs)`, `recipe` and `favourites`".

## Verify
- `scripts/check.sh` passes (TypeScript catches any leftover imports).
- `scripts/screenshots.sh agent-runs/issue-28/screenshots profile favourites`:
  - profile: no list, and the Favourites button sits above Log out
  - favourites: two items with minutes, and the header reads "< Profile"
- By hand in mock web (`EXPO_PUBLIC_MOCK=1 npx expo start --web`), go Profile → Favourites → item → back → back. The labels should read "< Favourites" and then "< Profile", and you should end on Profile.

## Risks
- "Opens new tab stacked on top" is read as a pushed stack screen, not a new bottom tab or modal. If Sam meant a modal, use `presentation: 'modal'` in step 3.
- Favourites is reached through a stack push from a tab. On web, a direct reload of `/favourites` has no history, so `router.back()` may do nothing. Recipe already has the same limitation, so it's accepted.
- Product rule: the profile still includes the favourites list, just one tap away.

## Not doing
- Renaming `RecipeBackButton` to a generic name.
- Favourite delete/edit from the list, sorting, or search.
- Any server or API change: `fetchFavourites` and its mock already exist.

## Questions
- None
