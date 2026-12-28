#!/usr/bin/env bash
# Runs ON THE SERVER: opens the four live games in Chromium and compares the
# code they run with what the game servers serve (deploy/check-games.mjs).
# Changes nothing. Exits 1 if anything is wrong.
#
#   bash /opt/cortexis/deploy/server/check-games.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
# The build image has Chromium, and the website build installed puppeteer-core.
# Host network: the script also reads the games on 127.0.0.1.
docker run --rm --init --network host --shm-size=512m --user "$(id -u):$(id -g)" -e HOME=/tmp \
  -v "$PWD:/src:ro" cortexis-builder node /src/deploy/check-games.mjs
