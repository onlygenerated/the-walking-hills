#!/usr/bin/env bash
set -euo pipefail
mkdir site
cp dashboard/index.html site/
cp -R review site/concepts
for pair in main:play develop:dev codex:codex claude:claude; do
  branch=${pair%:*}
  route=${pair#*:}
  ref=refs/remotes/origin/$branch
  if ! git rev-parse --verify --quiet "$ref" >/dev/null; then ref=HEAD; fi
  folder=$(mktemp -d)
  git archive "$ref" | tar -x -C "$folder"
  (cd "$folder" && npm ci && npm test && npm run build -- --base ./)
  cp -R "$folder/dist" "site/$route"
done
