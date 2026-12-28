#!/usr/bin/env bash
# Run on your Mac, from anywhere in this repo. Uploads the code to the server
# and runs the build and release there (deploy/server/remote-deploy.sh).
#
#   bash deploy/deploy.sh          the website and the admin portal
#   bash deploy/deploy.sh games    the four games
#
# What is uploaded: every file git tracks, plus new files git does not ignore.
# What never is: .env files, node_modules, build output, local game data, the
# local-only cortexis-tools folder. The server keeps its own .env and data.
set -euo pipefail
SERVER="${SERVER:-deploy@13.140.220.173}"
APP_DIR="${APP_DIR:-/opt/cortexis}"
cd "$(git rev-parse --show-toplevel)"
case "${1:-}" in
  "") script=remote-deploy.sh ;;
  games) script=deploy-games.sh ;;
  *) echo "Usage: bash deploy/deploy.sh [games]" >&2; exit 1 ;;
esac

echo "Deploying branch $(git rev-parse --abbrev-ref HEAD) @ $(git rev-parse --short HEAD) to $SERVER"
if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  echo "Note: you have uncommitted changes; they will be deployed too."
fi

list="$(mktemp)"
trap 'rm -f "$list"' EXIT
git ls-files -co --exclude-standard | grep -vE '^(cortexis-tools/|logooo\.png$)' > "$list"

# Folders and files go up group-writable (folders setgid) for the shared
# cortexis group (server/10-shared-group.sh), so either operator can deploy next.
# Folder times are skipped: only a folder's owner may set them.
rsync -az --omit-dir-times --no-owner --no-group --chmod=Dg+rwxs,Fg+rw --files-from="$list" ./ "$SERVER:$APP_DIR/"
ssh "$SERVER" "FORCE=${FORCE:-} bash $APP_DIR/deploy/server/$script"
echo
echo "Done: https://cortexissolutionhub.com"
