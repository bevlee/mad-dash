#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
repo=$(mktemp -d)
trap 'rm -rf "$repo"' EXIT
cp -R .githooks release-notes.js version.json "$repo/"
cd "$repo"
unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE
git init -q
git config user.name Test
git config user.email test@example.invalid
git config commit.gpgsign false
git config core.hooksPath .githooks
printf '## Unreleased\n\n## 1.0.0\n### Added\n- First race\n' > CHANGELOG.md
git add .
git commit -qm baseline

echo first > game.js
git add game.js
git hook run pre-commit
git commit -qm fallback
test "$(grep -c 'Updated game.js' CHANGELOG.md)" = 1
git diff --exit-code HEAD
node -e "require('node:assert').equal(require('./release-notes').read()[0].version,'1.0.0')"

echo second >> game.js
node release-notes.js add Fixed 'Rejoining keeps your racer.'
git add game.js CHANGELOG.md releases
git commit -qm described
test "$(grep -c 'Updated game.js' CHANGELOG.md)" = 1

echo third >> game.js
git add game.js
node release-notes.js add Internal 'Unrelated local work'
git commit -qm partial
git show HEAD:CHANGELOG.md > committed
test "$(grep -c 'Updated game.js' committed)" = 2
if grep -q 'Unrelated local work' committed; then exit 1; fi
grep -q 'Unrelated local work' CHANGELOG.md
git diff --exit-code --cached
git add CHANGELOG.md
git commit -qm notes
test "$(grep -c 'Updated game.js' CHANGELOG.md)" = 2
echo 'Changelog hook checks passed'
