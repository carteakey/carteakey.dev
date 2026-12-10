#!/usr/bin/env bash
# cdev-166 verification: build the origin/main baseline in a separate worktree,
# build this branch, and diff the two _site outputs.
#
# Known dynamic regions are normalized first (normalize-dynamic.py): QOTD
# (Math.random), the /about/ random fact, ask/corpus.json builtAt, and the
# site status strip (local per-build history log). The branch .cache is seeded
# from the baseline so all network-fetched data (GitHub etc.) is identical.
# After normalization the diff must be empty.
set -uo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BASE_WT="$HOME/repos/carteakey.dev-wt/ns-cdev-166-base"
BASE_SITE="$HOME/.cache/ns-cdev166-base"
DIFF_LOG="/tmp/cdev166-diff.log"

echo "== building baseline (origin/main) in $BASE_WT =="
git -C "$BASE_WT" checkout --detach origin/main >/dev/null 2>&1 || true
( cd "$BASE_WT" && npm run build ) > /tmp/cdev166-base-build.log 2>&1 || {
  echo "baseline build FAILED"; tail -20 /tmp/cdev166-base-build.log; exit 1;
}
rm -rf "$BASE_SITE"
mv "$BASE_WT/_site" "$BASE_SITE"

echo "== seeding branch .cache from baseline (fetch caches, image cache, status logs) =="
rm -rf "$HERE/.cache"
cp -a "$BASE_WT/.cache" "$HERE/.cache"

echo "== building branch in $HERE =="
( cd "$HERE" && npm run build ) > /tmp/cdev166-branch-build.log 2>&1 || {
  echo "branch build FAILED"; tail -20 /tmp/cdev166-branch-build.log; exit 1;
}

echo "== normalizing known-dynamic regions =="
python3 "$HERE/normalize-dynamic.py" "$BASE_SITE"
python3 "$HERE/normalize-dynamic.py" "$HERE/_site"

echo "== diff -r baseline vs branch =="
# page-list/index.html is excluded from the byte diff: it renders
# collections.allPages unsorted, and getAll() ordering is nondeterministic
# between builds even on origin/main (verified: two consecutive baseline
# rebuilds differ). Its URL inventory is compared sorted below instead.
if diff -r -x page-list "$BASE_SITE" "$HERE/_site" > "$DIFF_LOG"; then
  echo "byte-identical (excluding page-list)"
else
  echo "DIFFERENCES FOUND:"
  head -40 "$DIFF_LOG"
  exit 1
fi

echo "== page-list URL inventory (sorted) =="
BASE_PL="$BASE_SITE/page-list/index.html"
BRANCH_PL="$HERE/_site/page-list/index.html"
if diff <(grep -o 'href="[^"]*"' "$BASE_PL" | sort) \
        <(grep -o 'href="[^"]*"' "$BRANCH_PL" | sort); then
  echo IDENTICAL
  exit 0
fi
exit 1