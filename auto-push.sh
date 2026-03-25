#!/usr/bin/env sh

set -e

CURRENT_BRANCH=$(git rev-parse --abbrev-ref HEAD 2>/dev/null)

if [ -z "$CURRENT_BRANCH" ]; then
  echo "Error: cannot detect current branch"
  exit 1
fi

COMMIT_MESSAGE=${1:-"auto update: $(date '+%Y-%m-%d %H:%M:%S')"}

echo "Current branch: $CURRENT_BRANCH"
echo "Running build..."

npm run build

echo "Build success"

git add .

if git diff --cached --quiet; then
  echo "No changes to commit"
  exit 0
fi

git commit -m "$COMMIT_MESSAGE"
git push origin "$CURRENT_BRANCH"

echo "Push success"