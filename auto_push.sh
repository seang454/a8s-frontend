#!/usr/bin/env bash

BUILD_LOG=""
LINT_LOG=""

pause_before_exit() {
  if [ -r /dev/tty ]; then
    printf "\nPress Enter to close..." > /dev/tty
    read -r _ < /dev/tty || true
  else
    echo
    echo "No interactive terminal detected. Keeping this open for 30 seconds..."
    sleep 30
  fi
}


cleanup() {
  exit_code=$?

  for log in "$LINT_LOG" "$BUILD_LOG"; do
    if [ -n "$log" ] && [ -f "$log" ]; then
      if [ "$exit_code" -eq 0 ]; then
        rm -f "$log"
      else
        echo
        echo "Log saved at: $log"
      fi
    fi
  done

  if [ "$exit_code" -ne 0 ]; then
    pause_before_exit
  fi
}

auto_push_main() {
  set -euo pipefail
  trap cleanup EXIT

  CURRENT_BRANCH=$(git rev-parse --abbrev-ref HEAD 2>/dev/null)

  if [ -z "$CURRENT_BRANCH" ]; then
    echo "Error: cannot detect current branch"
    return 1
  fi

  COMMIT_MESSAGE=${1:-"auto update: $(date '+%Y-%m-%d %H:%M:%S')"}

  echo "Current branch: $CURRENT_BRANCH"

  # -------- LINT STEP --------
  echo "Running lint..."

  LINT_LOG=$(mktemp -t auto-push-lint.XXXXXX.log)

  if ! npm run lint >"$LINT_LOG" 2>&1; then
    echo "Lint failed"
    echo "----- Lint error log -----"
    cat "$LINT_LOG"
    return 1
  fi

  cat "$LINT_LOG"
  rm -f "$LINT_LOG"
  LINT_LOG=""

  echo "Lint success"

  # -------- BUILD STEP --------
  echo "Running build..."

  BUILD_LOG=$(mktemp -t auto-push-build.XXXXXX.log)

  if ! npm run build >"$BUILD_LOG" 2>&1; then
    echo "Build failed"
    echo "----- Build error log -----"
    cat "$BUILD_LOG"
    return 1
  fi

  cat "$BUILD_LOG"
  rm -f "$BUILD_LOG"
  BUILD_LOG=""

  echo "Build success"

  # -------- GIT STEP --------
  git add .

  if git diff --cached --quiet; then
    echo "No changes to commit"
    return 0
  fi

  git commit -m "$COMMIT_MESSAGE"
  git push origin "$CURRENT_BRANCH"

  echo "Push success"
}

( auto_push_main "$@" )
exit_code=$?

return "$exit_code" 2>/dev/null || exit "$exit_code"