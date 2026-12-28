#!/usr/bin/env bash
# Builds the web app in mock mode and saves iPhone-size screenshots of it.
# Usage: scripts/screenshots.sh <out-dir> [screen...]
#   scripts/screenshots.sh shots                    # every screen
#   scripts/screenshots.sh shots recipe profile     # only these two
# Screens: login, ingredients, suggestions, recipe, recipe-chat,
#          recipe-chat-resumed, profile, favourites, tastes, setup-basics,
#          setup-diet, setup-done
# Needs no .env, server or API key. Never deploy the mock build it makes.

set -euo pipefail

out_arg=${1:?out-dir: where to save the PNGs}
shift
mkdir -p "$out_arg"
out_dir=$(cd "$out_arg" && pwd)      # absolute, before we cd elsewhere

cd "$(dirname "$0")/.."              # repo root
root=$PWD

build_dir=$(mktemp -d)
trap 'rm -rf "$build_dir"' EXIT      # always clean up, even on failure

# 1. Playwright and its browser (CI machines also need system libraries)
echo "▶ install Playwright"
(cd scripts/screenshots && npm ci --silent)
if [ -n "${CI:-}" ]; then
  (cd scripts/screenshots && npx playwright install --with-deps chromium)
else
  (cd scripts/screenshots && npx playwright install chromium)
fi

# 2. Web build with the mock flag. EXPO_PUBLIC_MOCK is baked in at build time.
echo "▶ build web app (mock mode)"
(cd mobile && EXPO_PUBLIC_MOCK=1 npx expo export --platform web --output-dir "$build_dir")

# 3. Capture
echo "▶ capture"
node "$root/scripts/screenshots/capture.mjs" "$build_dir" "$out_dir" "$@"
