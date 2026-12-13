#!/usr/bin/env bash
# Runs one stage of the agent workflow with a chosen tool.
# Usage: scripts/agent.sh <plan|implement|review> <task-or-slug> [claude|codex]
#   scripts/agent.sh plan "Add a clear-all button"
#   scripts/agent.sh implement clear-all-button
#   scripts/agent.sh review clear-all-button codex

set -euo pipefail
cd "$(dirname "$0")/.."

stage=${1:?stage: plan, implement or review}
task=${2:?task description (plan) or slug (implement/review)}
tool=${3:-claude}

# Which instructions file each stage follows
case "$stage" in
  plan)      role=planner ;;
  implement) role=implementer ;;
  review)    role=reviewer ;;
  *) echo "Unknown stage: $stage"; exit 1 ;;
esac

# Model and effort per stage. The implementer's effort comes from the plan.
case "$stage" in
  plan|review) model=opus;   effort=high ;;
  implement)   model=sonnet
               effort=$(grep -m1 -i '^Implementer effort:' "agent-runs/$task/plan.md" 2>/dev/null \
                        | awk '{print tolower($NF)}')
               effort=${effort:-medium} ;;
esac

prompt="Read AGENTS.md, then read and follow docs/agents/$role.md.
You are running headless: nobody can answer questions, so follow the instructions for that case.
Task: $task"

echo "▶ $stage with $tool ($model, effort $effort)"

case "$tool" in
  claude)
    claude -p "$prompt" \
      --model "$model" --effort "$effort" \
      --permission-mode acceptEdits \
      --allowedTools "Bash(git status*)" "Bash(git diff*)" "Bash(git log*)" "Bash(git switch*)" \
               "Bash(git add*)" "Bash(git commit*)" "Bash(git branch*)" \
               "Bash(gh issue view *)" \
               "Bash(scripts/check.sh*)" "Bash(./scripts/check.sh*)" "Bash(bash scripts/check.sh*)" \
               "Bash(scripts/screenshots.sh*)" "Bash(./scripts/screenshots.sh*)" "Bash(bash scripts/screenshots.sh*)" \
               "Bash(npx tsc *)" "Bash(npx expo lint*)" "Bash(npm test*)" ;;
  codex)
    # Codex has its own model names. Check `codex exec --help` before first use.
    codex exec --full-auto -c model_reasoning_effort="$effort" "$prompt" ;;
  *) echo "Unknown tool: $tool"; exit 1 ;;
esac