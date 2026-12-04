#!/usr/bin/env bash
# Runs every check. Exits 1 if any fail.
# Usage: scripts/check.sh

cd "$(dirname "$0")/.."      # always run from the repo root
export CI=true               # stops tools from waiting for input (e.g. test watch mode)
failed=()

run() {                      # run <name> <folder> <command...>
  local name=$1 dir=$2; shift 2
  echo "▶ $name"
  if (cd "$dir" && "$@"); then echo "✔ $name"; else echo "✘ $name"; failed+=("$name"); fi
}

# 1. Typecheck
run "typecheck mobile" mobile npx tsc --noEmit
[ -f proxy/tsconfig.json ]  && run "typecheck proxy"  proxy  npx tsc --noEmit
[ -f server/tsconfig.json ] && run "typecheck server" server npx tsc --noEmit

# 2. Lint
run "lint mobile" mobile npx expo lint

# 3. Tests (only folders that have a "test" script in package.json)
for dir in mobile proxy server; do
  grep -q '"test"' "$dir/package.json" 2>/dev/null && run "test $dir" "$dir" npm test
done

# 4. Web build (to a temp folder, so dist/ isn't touched)
tmp=$(mktemp -d)
run "web build" mobile npx expo export --platform web --output-dir "$tmp"
rm -rf "$tmp"

# Summary
echo
if [ ${#failed[@]} -eq 0 ]; then echo "All checks passed"; else echo "Failed: ${failed[*]}"; exit 1; fi