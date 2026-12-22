#!/bin/sh
# Finds test files that fail only because the rename changed their sample data.
#   sh restore-sample-tests.sh <upstream tag> <test file>...
# Each file gets upstream's text back. If it then passes against the renamed code, it joins
# sample-tests.txt; otherwise the renamed text is restored, and the failure is a real one.
set -eu
tools=$(cd "$(dirname "$0")" && pwd)
tag=$1
shift
for file in "$@"; do
  case $file in
    apps/desktop/* | apps/server/* | apps/web/*) dir=$(echo "$file" | cut -d/ -f1-2) config= ;;
    packages/client-runtime/*) dir=packages/client-runtime config= ;;
    *) dir=$(echo "$file" | cut -d/ -f1-2) config="--config ../../vite.config.ts --dir ." ;;
  esac
  kept=$(mktemp)
  cp "$file" "$kept"
  git show "$tag:$file" >"$file"
  # shellcheck disable=SC2086 -- config is a list of flags
  if (cd "$dir" && vp test run $config "${file#"$dir"/}" >/dev/null 2>&1 </dev/null); then
    grep -qxF "$file" "$tools/sample-tests.txt" || echo "$file" >>"$tools/sample-tests.txt"
    echo "sample data: $file"
  else
    cp "$kept" "$file"
    echo "STILL FAILS: $file"
  fi
  rm -f "$kept"
done
