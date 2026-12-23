#!/bin/bash
# session-preflight.sh
# The session-start check: run by Claude Code as a SessionStart hook (.claude/settings.json),
# before the session's first prompt, it says whether this checkout has what a session here
# expects, and tells the session to report anything missing in the start's report. Armature's
# scripts/session-preflight.sh is the model, cut to this repository (armature-practice GitHub
# issue #31).
#
# Every failure it looks for has happened in one Armature repo or another, and each was silent:
# the outside import of the shared practice never approved, so practice.md was dropped without a
# word (armature-ledger, 2026-12-21); a worktree with no github-issues skill, so no issue
# procedure; a worktree whose setup never ran (armature-practice's tooling.md, § Claude Code and
# § Orca). A session cannot tell a rule it never loaded from one that does not exist, so the check
# is made outside it, from the files themselves, and its answer is put in front of it.
#
# It lives here and not in armature-practice, although it is nearly the same in every repo:
# one of the things it reports is that armature-practice is missing, which a copy kept there could
# never say.
#
# It reads files only: no network, no hub, no git fetch, so it costs a fraction of a second and
# works offline. It never fails the session: whatever goes wrong inside it, it exits 0.
#
# Usage:
#   bash scripts/session-preflight.sh              # the hook: JSON for Claude Code on stdout
#   bash scripts/session-preflight.sh --text       # the same findings as plain lines
#   bash scripts/session-preflight.sh --self-test  # every check against temporary checkouts and a
#                                                  # temporary home; nothing outside mktemp touched

set -uo pipefail

# The findings for one checkout, one per line: "missing <what>" for something a session here
# would silently lack, "note <what>" for something to know. Nothing is printed when all is well.
#   $1  the checkout (this script's own, in the hook)
#   $2  the home directory to look in (the real one, in the hook)
findings() {
  local project=${1-} home=${2-} git_dir common_dir main branch
  local practice="$home/Dev/armature-practice/claude/practice.md"

  # The shared practice, imported by CLAUDE.md from outside the repository.
  if [ ! -f "$practice" ]; then
    echo "missing ~/Dev/armature-practice is not on this machine, so practice.md, hub-client.md and the close load nothing (CLAUDE.md, \"Where this repo's instructions live\")"
  fi

  # The import's approval, which Claude Code keeps per project folder in ~/.claude.json. A
  # worktree has no entry of its own and is covered by its main checkout's (tooling.md, § Claude
  # Code), so either is enough.
  if git_dir=$(git -C "$project" rev-parse --path-format=absolute --git-dir 2>/dev/null) &&
     common_dir=$(git -C "$project" rev-parse --path-format=absolute --git-common-dir 2>/dev/null); then
    main=$(dirname "$common_dir")
  else
    git_dir="" common_dir="" main=$project
  fi
  if [ -f "$practice" ]; then
    case "$(import_approval "$home/.claude.json" "$project" "$main")" in
      approved) ;;
      unreadable) echo "note ~/.claude.json could not be read, so whether practice.md's import is approved is not known; ask the session to quote a line only practice.md holds" ;;
      *) echo "missing practice.md's import is not approved for this folder or for $main, so Claude Code drops it without a word; tooling.md, § Claude Code, has the check and the fix" ;;
    esac
  fi

  # The github-issues skill: one personal link, or a project one from before 2026-12-21.
  if [ ! -f "$home/.claude/skills/github-issues/SKILL.md" ] &&
     [ ! -f "$project/.claude/skills/github-issues/SKILL.md" ]; then
    echo "missing the github-issues skill, so this session has no issue procedure: run ~/Dev/armature-practice/scripts/link-skill.sh"
  fi

  # A linked worktree, which is every Orca workspace, starts with only what git tracks; setup
  # (orca.yaml, scripts/worktree-setup.sh) installs and builds.
  if [ -n "$git_dir" ] && [ "$git_dir" != "$common_dir" ]; then
    if [ ! -d "$project/node_modules" ]; then
      echo "missing setup has not run in this worktree (no node_modules), so lint, the type-check and the tests cannot run: run bash scripts/worktree-setup.sh, or check Orca's Project Settings -> Worktree hooks"
    elif [ ! -f "$project/dist/armature-mcp.mjs" ]; then
      echo "missing setup's build did not finish (no dist/armature-mcp.mjs), so stdio.test.ts is skipped: run bash scripts/worktree-setup.sh again"
    fi
    echo "note the contract tests' database (armature_mcp_contract) and hub (port 3199) are one for every worktree of this repository: before a run, check that no other workspace's session is running them (CLAUDE.md, Build and test)"
  fi

  # The branch. Orca names a new workspace's branch for the workspace; the practice names it for
  # the unit of work, before the first edit (practice.md, Branches item 1).
  branch=$(git -C "$project" symbolic-ref --quiet --short HEAD 2>/dev/null || echo "")
  if [ -z "$branch" ]; then
    echo "note HEAD is detached; branch before the first edit"
  elif [ "$branch" != main ] && ! branch_named_for_work "$branch"; then
    echo "note the branch \"$branch\" is not named for its work (CLAUDE.md, Branches and commits): once the work is chosen, rename it with git branch -m before the first edit"
  fi
}

# Whether a branch follows CLAUDE.md's naming (Branches and commits): a milestone of
# docs/plan.md §12, or the type of the commits it holds.
branch_named_for_work() {
  case "${1-}" in
    m[0-9]*/?*|feat/?*|fix/?*|test/?*|docs/?*|chore/?*|ci/?*) return 0 ;;
    *) return 1 ;;
  esac
}

# "approved" when ~/.claude.json records the outside imports as approved for either folder,
# "unreadable" when the file cannot be parsed, anything else otherwise.
import_approval() {
  local file=${1-} a=${2-} b=${3-}
  [ -f "$file" ] || { echo absent; return 0; }
  command -v python3 >/dev/null 2>&1 || { echo unreadable; return 0; }
  python3 -I - "$file" "$a" "$b" <<'PY' 2>/dev/null || echo unreadable
import json, sys
path, *folders = sys.argv[1:]
try:
    projects = json.load(open(path)).get("projects", {})
except Exception:
    print("unreadable"); sys.exit(0)
ok = any(projects.get(f, {}).get("hasClaudeMdExternalIncludesApproved") is True for f in folders)
print("approved" if ok else "not-approved")
PY
}

# The findings as the text the session reads.
report() {
  local lines=${1-} missing
  missing=$(printf '%s\n' "$lines" | grep -c '^missing ' || true)
  echo "Session-start check (scripts/session-preflight.sh, run by .claude/settings.json):"
  if [ "$missing" -eq 0 ]; then
    echo "- everything a session here expects is present: the shared practice, its approval, the github-issues skill, and in a worktree its setup's install and build"
  fi
  printf '%s\n' "$lines" | sed -n 's/^missing \(.*\)/- MISSING: \1/p; s/^note \(.*\)/- \1/p'
  if [ "$missing" -gt 0 ]; then
    echo "Report each MISSING line in the start's report, before anything else: each is something this session would otherwise lack without knowing it."
  fi
}

self_test_fails=0
check() {
  local label=$1 got=$2 expected=$3
  if [ "$got" = "$expected" ]; then
    printf '  ok    %-34s %s\n' "$label" "$got"
  else
    printf '  FAIL  %-34s %s, expected %s\n' "$label" "$got" "$expected"
    self_test_fails=$((self_test_fails + 1))
  fi
}

# Whether the findings for a checkout include a line starting with the given text.
has() {
  if printf '%s\n' "$1" | grep -q "^$2"; then echo yes; else echo no; fi
}

self_test() {
  local tmp home main wt out b
  echo "session-preflight.sh --self-test"
  tmp=$(mktemp -d)
  home="$tmp/home"
  main="$tmp/Dev/armature-mcp"
  wt="$tmp/orca/workspaces/armature-mcp/oyster"
  mkdir -p "$home/Dev/armature-practice/claude" "$home/.claude/skills/github-issues" "$main"
  printf 'practice\n' > "$home/Dev/armature-practice/claude/practice.md"
  printf 'skill\n' > "$home/.claude/skills/github-issues/SKILL.md"
  git -C "$main" init -q -b main
  git -C "$main" -c user.name=t -c user.email=t@t commit -q --allow-empty -m init
  git -C "$main" worktree add -q -b mossglenn/oyster "$wt"
  main=$(cd "$main" && pwd -P); wt=$(cd "$wt" && pwd -P)
  python3 -I -c 'import json,sys; json.dump({"projects":{sys.argv[2]:{"hasClaudeMdExternalIncludesApproved":True}}},open(sys.argv[1],"w"))' \
    "$home/.claude.json" "$main"

  echo "  the primary checkout, everything present"
  out=$(findings "$main" "$home")
  check "nothing missing" "$(has "$out" missing)" no
  check "no branch note on main" "$(has "$out" 'note the branch')" no
  check "no worktree note" "$(has "$out" 'note the contract')" no

  echo "  a fresh worktree: setup's work and the branch's name"
  out=$(findings "$wt" "$home")
  check "approval found through main" "$(has "$out" 'missing practice.md')" no
  check "setup not run" "$(has "$out" 'missing setup has not run')" yes
  check "the shared contract hub noted" "$(has "$out" 'note the contract')" yes
  check "Orca's branch name noted" "$(has "$out" 'note the branch')" yes

  echo "  the same worktree once setup has run and the branch is renamed"
  mkdir -p "$wt/node_modules" "$wt/dist"
  check "an unfinished build" "$(has "$(findings "$wt" "$home")" "missing setup's build")" yes
  : > "$wt/dist/armature-mcp.mjs"
  git -C "$wt" branch -q -m chore/orca-setup
  out=$(findings "$wt" "$home")
  check "nothing missing" "$(has "$out" missing)" no
  check "no branch note" "$(has "$out" 'note the branch')" no
  git -C "$wt" checkout -q --detach
  check "a detached HEAD noted" "$(has "$(findings "$wt" "$home")" 'note HEAD is detached')" yes

  echo "  what a home directory can lack"
  rm "$home/.claude/skills/github-issues/SKILL.md"
  check "no skill" "$(has "$(findings "$main" "$home")" 'missing the github-issues skill')" yes
  mkdir -p "$main/.claude/skills/github-issues"; : > "$main/.claude/skills/github-issues/SKILL.md"
  check "a project skill counts" "$(has "$(findings "$main" "$home")" 'missing the github-issues')" no
  printf '{"projects":{}}' > "$home/.claude.json"
  check "no approval" "$(has "$(findings "$main" "$home")" 'missing practice.md')" yes
  printf 'not json' > "$home/.claude.json"
  check "an unreadable ~/.claude.json" "$(has "$(findings "$main" "$home")" 'note ~/.claude.json')" yes
  rm "$home/Dev/armature-practice/claude/practice.md"
  out=$(findings "$main" "$home")
  check "no armature-practice" "$(has "$out" 'missing ~/Dev/armature-practice')" yes
  check "then no approval line" "$(has "$out" 'missing practice.md')" no

  echo "  branch names"
  for b in m3/evaluation m12/x feat/x fix/x test/x docs/x chore/x ci/x; do
    check "$b" "$(branch_named_for_work "$b" && echo named || echo unnamed)" named
  done
  for b in mossglenn/oyster oyster m3 m/x mx/y docs/ phase-8/x; do
    check "$b" "$(branch_named_for_work "$b" && echo named || echo unnamed)" unnamed
  done

  echo "  the report"
  check "a MISSING line and the instruction" \
    "$(report "missing x" | grep -c -e '- MISSING: x' -e '^Report each MISSING')" 2
  check "all present, no instruction" "$(report "" | grep -c '^Report each MISSING')" 0

  git -C "$tmp/Dev/armature-mcp" worktree remove --force "$wt" 2>/dev/null || true
  rm -rf "$tmp"
  if [ "$self_test_fails" -ne 0 ]; then
    echo "FAIL  $self_test_fails case(s) wrong"
    exit 1
  fi
  echo "PASS  every case"
}

if [ "${1-}" = "--self-test" ]; then
  self_test
  exit 0
fi

project=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
lines=$(findings "$project" "$HOME" 2>/dev/null || true)
text=$(report "$lines")

if [ "${1-}" = "--text" ]; then
  printf '%s\n' "$text"
  exit 0
fi

# The hook's answer: the findings into the session's context, and a one-line message to the
# person only when something is missing. Without python3 to encode the JSON, plain text on
# stdout, which Claude Code also adds to a SessionStart's context.
if command -v python3 >/dev/null 2>&1; then
  python3 -I - "$text" <<'PY' || printf '%s\n' "$text"
import json, sys
text = sys.argv[1]
missing = sum(1 for line in text.splitlines() if line.startswith("- MISSING: "))
out = {"hookSpecificOutput": {"hookEventName": "SessionStart", "additionalContext": text}}
if missing:
    out["systemMessage"] = f"Session-start check: {missing} missing; the session will report them."
print(json.dumps(out))
PY
else
  printf '%s\n' "$text"
fi
exit 0
