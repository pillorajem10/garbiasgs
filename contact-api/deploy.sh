#!/usr/bin/env bash
set -euo pipefail

ENV_FILE="$1"
SOURCE_DIR="$(cd "$(dirname "$0")" && pwd)"
IMAGE=garbiasgs-contact
SERVICE=garbiasgs-contact
CANDIDATE=garbiasgs-contact-candidate
SERVICE_PORT=5175
CANDIDATE_PORT=5176
OUTBOX_VOLUME=garbiasgs-contact-outbox

fail() {
  echo "ERROR: contact form email: $1"
  exit 1
}

wait_for_health() {
  for _ in $(seq 1 20); do
    if curl -sf -m 3 "http://127.0.0.1:$1/api/contact/health" >/dev/null; then return 0; fi
    sleep 1
  done
  return 1
}

start_service() {
  docker run -d --name "$SERVICE" --restart always \
    --log-opt max-size=10m --log-opt max-file=5 \
    --env-file "$ENV_FILE" -v "$OUTBOX_VOLUME:/app/data" \
    -p "127.0.0.1:$SERVICE_PORT:3000" "$1" >/dev/null
}

remove_candidate() {
  docker rm -f "$CANDIDATE" >/dev/null 2>&1 || true
}

[ -r "$ENV_FILE" ] || fail "settings file $ENV_FILE is missing or not readable by $(whoami)"

DOCKER_BUILDKIT=0 docker build -t "$IMAGE:candidate" "$SOURCE_DIR" ||
  fail "build failed, the previous version was not touched"

remove_candidate
trap remove_candidate EXIT

docker run -d --name "$CANDIDATE" --env-file "$ENV_FILE" \
  -p "127.0.0.1:$CANDIDATE_PORT:3000" "$IMAGE:candidate" >/dev/null ||
  fail "new version could not start, the previous version was not touched"

if ! wait_for_health "$CANDIDATE_PORT"; then
  docker logs --tail 30 "$CANDIDATE" || true
  fail "new version is not healthy, the previous version was not touched"
fi

is_mail_ok=true
docker exec "$CANDIDATE" node src/checkMail.mjs || is_mail_ok=false

is_service_running=false
if [ "$(docker inspect -f '{{.State.Running}}' "$SERVICE" 2>/dev/null || true)" = "true" ]; then
  is_service_running=true
fi

if [ "$is_mail_ok" = false ] && [ "$is_service_running" = true ]; then
  fail "mail server login failed, the previous version was not touched"
fi

remove_candidate

previous_image="$(docker inspect -f '{{.Image}}' "$SERVICE" 2>/dev/null || true)"
docker rm -f "$SERVICE" >/dev/null 2>&1 || true

if ! start_service "$IMAGE:candidate" || ! wait_for_health "$SERVICE_PORT"; then
  docker logs --tail 30 "$SERVICE" || true
  docker rm -f "$SERVICE" >/dev/null 2>&1 || true
  if [ -n "$previous_image" ] && start_service "$previous_image"; then
    echo "Restored the previous version"
  fi
  fail "new version did not start"
fi

docker tag "$IMAGE:candidate" "$IMAGE:latest"

[ "$is_mail_ok" = true ] || fail "service is running and saving inquiries, but the mail server login failed"

echo "Contact API healthy, mail server login OK"
