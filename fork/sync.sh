#!/bin/sh
# Brings an upstream stable release into Postern.
#   sh fork/sync.sh v0.1.18
# Builds the vendor tree for the tag in its own worktree, commits it on `vendor`, and merges that
# into the current branch. Renames never conflict, because both sides of the merge carry them.
set -eu
tag=${1:?usage: sh fork/sync.sh <upstream tag>}
root=$(git rev-parse --show-toplevel)
cd "$root"
[ -z "$(git status --porcelain)" ] || { echo "Commit or stash your changes first." >&2; exit 1; }

git fetch --no-tags upstream "refs/tags/$tag:refs/tags/$tag"
tree=$(dirname "$root")/postern-vendor
[ ! -e "$tree" ] || { echo "$tree already exists; remove it first." >&2; exit 1; }
git worktree add --detach "$tree" "$tag"
trap 'git -C "$root" worktree remove --force "$tree"' EXIT

sh "$root/fork/build-vendor-tree.sh" "$tree"
git -C "$tree" add -A
commit=$(git commit-tree "$(git -C "$tree" write-tree)" -p vendor -p "$tag" \
  -m "chore(vendor): T3 Code $tag as Postern")
git update-ref refs/heads/vendor "$commit"

git merge --no-commit --no-ff vendor || {
  echo "Resolve the conflicts, then run the checks in fork/README.md and commit." >&2
  exit 1
}
echo "Merged $tag. Run the checks in fork/README.md, then commit."
