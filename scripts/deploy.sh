#!/bin/sh
# Builds the site from the last commit (HEAD), not the working tree, then rsyncs it
# to the web server. Uncommitted changes are never published.
#
# Configure in .deploy.env (git-ignored), e.g.:
#   DEPLOY_TARGET="user@example.com:/var/www/benpoole.com/"
#   RSYNC_FLAGS="--delete"     # optional extra rsync flags
set -eu

repo=$(git rev-parse --show-toplevel)
cd "$repo"
[ -f .deploy.env ] && . ./.deploy.env

if [ ! -d node_modules ]; then
  echo "deploy: node_modules missing; run 'npm install' first" >&2
  exit 1
fi

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

git archive HEAD | tar -x -C "$tmp"
ln -s "$repo/node_modules" "$tmp/node_modules"
(cd "$tmp" && node scripts/build.js)

if [ -z "${DEPLOY_TARGET:-}" ]; then
  echo "deploy: DEPLOY_TARGET not set (see .deploy.env); built but not uploaded."
  exit 0
fi

# shellcheck disable=SC2086
rsync -avz --exclude .DS_Store ${RSYNC_FLAGS:-} "$tmp/_site/" "$DEPLOY_TARGET"
echo "deploy: published to $DEPLOY_TARGET"
