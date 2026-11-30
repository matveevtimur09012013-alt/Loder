#!/usr/bin/env bash
set -euo pipefail
# Install root-owned in /usr/local/sbin/loder-deploy; only accepts a fixed repository digest.
export PATH=/usr/sbin:/usr/bin:/sbin:/bin
umask 077
cd /opt/loder
exec 9>/opt/loder/deploy.lock
flock -w 120 9
IFS= read -r image
[[ "$image" =~ ^ghcr\.io/maxcraftsman/loder@sha256:[a-f0-9]{64}$ ]] || { echo 'Invalid image reference' >&2; exit 2; }
port=3001
if [[ -f /opt/loder/port ]]; then IFS= read -r port </opt/loder/port; fi
[[ "$port" =~ ^[0-9]+$ ]] && (( port >= 1024 && port <= 65535 )) || exit 2
compose() { docker compose --project-name loder-prod --env-file /opt/loder/current.env -f /opt/loder/compose.yml "$@"; }
health() { curl --fail --silent --show-error --max-time 8 "http://127.0.0.1:$port/health" | grep -q '"ok":true'; }
docker pull "$image"
old=''
if [[ -f current.env ]]; then old="$(cat current.env)"; fi
if [[ -z "$old" ]] && ss -H -ltn "sport = :$port" | grep -q .; then echo 'Port is already occupied; aborting' >&2; exit 1; fi
printf 'LODER_IMAGE=%s\nLODER_PORT=%s\n' "$image" "$port" > current.env.new
mv current.env.new current.env
if compose up -d --no-build --wait --wait-timeout 90 && health; then
  printf '%s\n' "$old" > previous.env
  echo "Deployed $image"
else
  echo 'Deployment failed; rolling back' >&2
  if [[ -n "$old" ]]; then
    printf '%s\n' "$old" > current.env.new
    mv current.env.new current.env
    compose up -d --no-build --wait --wait-timeout 90 && health || echo 'Rollback failed; administrator intervention needed' >&2
  else
    compose down || true
    rm -f current.env
  fi
  exit 1
fi
