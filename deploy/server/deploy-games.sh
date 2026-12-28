#!/usr/bin/env bash
# Runs ON THE SERVER as deploy (deploy/deploy.sh games calls it after uploading
# the code). Builds the four games, swaps them in, clears Cloudflare's copies of
# changed files and checks the live games in a real browser. Safe to re-run;
# stops at the first error.
#
#   bash /opt/cortexis/deploy/server/deploy-games.sh
#
# Restarting a game ends its running matches, so it stops when people are in a
# room. FORCE=1 goes ahead anyway.
set -euo pipefail
cd "$(dirname "$0")/../.."
umask 002
games=(gotcha-rush typedash pickparty sketch-and-guess)
compose() { docker compose --profile games "$@"; }
log() { printf '\n== %s\n' "$*"; }

log "1/5 Build the images (the running ones are kept for rollback)"
for g in "${games[@]}"; do
  id="$(docker inspect -f '{{.Image}}' "cortexis-$g" 2>/dev/null || true)"
  if [ -n "$id" ]; then docker tag "$id" "cortexis-$g:rollback"; fi
done
compose build "${games[@]}"

log "2/5 Is anyone playing?"
# Rooms open right now, from each game's own counters.
rooms="$(for url in 3001/api/stats 4001/api/stats 5001/healthz 7001/healthz; do
  curl -fsS "http://127.0.0.1:$url" 2>/dev/null | grep -o '"rooms":[0-9]*' | cut -d: -f2 || true
done | paste -sd+ | bc)"
echo "Open rooms: ${rooms:-0}"
if [ "${rooms:-0}" -gt 0 ] && [ "${FORCE:-}" != 1 ]; then
  echo "People are in a room. Nothing was changed. Try again later, or run with FORCE=1."
  exit 3
fi

log "3/5 Start the new games"
compose up -d --no-deps "${games[@]}"
for port in 3001 4001 5001 7001; do
  for i in $(seq 1 60); do
    curl -fsS -o /dev/null "http://127.0.0.1:$port/healthz" 2>/dev/null && continue 2
    sleep 1
  done
  echo "The game on port $port did not become ready in 60 seconds."; compose logs --tail=40; exit 1
done
echo "All four are ready."

log "4/5 Clear Cloudflare's copies of changed files"
python3 deploy/cloudflare-purge.py --services gotcha typedash pickparty sketch

log "5/5 Check the live games in a browser"
bash deploy/server/check-games.sh
