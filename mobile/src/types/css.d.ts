// Lets TypeScript accept CSS imports (web-only styles).
// Expo's generated expo-env.d.ts does this locally, but it's git-ignored,
// so CI needs this committed copy. Just done to pass Typescript checks, not for actual CSS typing.
declare module "*.css";