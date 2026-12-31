#!/usr/bin/env bash
# Run on the server with sudo. Keeps Nginx logs for 90 days instead of 14 and
# adds the site's hostname to the end of every access log line, so the website
# and the games can be told apart. Safe to re-run.
#
#   sudo bash deploy/server/11-nginx-logs.sh
#
# Undo: copy the two backups it names back into place, then
#   nginx -t && systemctl reload nginx
set -euo pipefail
[ "$(id -u)" -eq 0 ] || { echo "Run with sudo."; exit 1; }
conf="${NGINX_CONF:-/etc/nginx/nginx.conf}"
rotate="${LOGROTATE_CONF:-/etc/logrotate.d/nginx}"
backup="/root/nginx-logs-config-$(date +%Y%m%dT%H%M%S)"

if ! grep -q 'log_format with_host' "$conf"; then
  grep -qE '^\s*access_log /var/log/nginx/access\.log;' "$conf" || { echo "Unexpected access_log line in $conf; nothing changed."; exit 1; }
fi
grep -qE '^\s*rotate [0-9]+' "$rotate" || { echo "No rotate line in $rotate; nothing changed."; exit 1; }

install -d -m 700 "$backup"
cp -p "$conf" "$backup/nginx.conf"
cp -p "$rotate" "$backup/logrotate-nginx"
echo "Backups in $backup"

# The usual "combined" format with the hostname added last, so tools that read
# the old format still work.
if ! grep -q 'log_format with_host' "$conf"; then
  sed -i -E "s|^(\s*)access_log /var/log/nginx/access\.log;|\1log_format with_host '\$remote_addr - \$remote_user [\$time_local] \"\$request\" \$status \$body_bytes_sent \"\$http_referer\" \"\$http_user_agent\" \"\$host\"';\n\1access_log /var/log/nginx/access.log with_host;|" "$conf"
fi
sed -i -E 's/^(\s*)rotate [0-9]+/\1rotate 90/' "$rotate"

if ! nginx -t -c "$conf" || ! logrotate -d "$rotate" >/dev/null 2>&1; then
  cp -p "$backup/nginx.conf" "$conf"; cp -p "$backup/logrotate-nginx" "$rotate"
  echo "Check failed; both files put back. Nothing changed."; exit 1
fi
[ -n "${NGINX_CONF:-}" ] || systemctl reload nginx
grep -nE 'log_format|access_log' "$conf"; grep -n 'rotate ' "$rotate"
