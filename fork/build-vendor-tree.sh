#!/bin/sh
# Rewrites the checked-out upstream tree in place into Postern's vendor tree.
#   sh build-vendor-tree.sh <checkout>
# Needs the Node version package.json pins, and network access for the install.
set -eu
tools=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$1" && pwd)
store=$(mktemp -d)
trap 'rm -rf "$store"' EXIT
cd "$root"
node "$tools/transform.mjs" .
pnpm=$(node -p 'require("./package.json").packageManager')
npx --yes "$pnpm" install --no-frozen-lockfile
node "$tools/rekey-i18n.mjs" save . "$store"
for app in web desktop; do
  (cd "apps/$app" && node node_modules/gt/bin/main.js generate)
done
node "$tools/rekey-i18n.mjs" restore . "$store"
node_modules/.bin/vp fmt
