#!/usr/bin/env bash
# deploy.sh: template for a self-hosted app (git checkout on a VM, systemd services,
# Cloudflare Tunnel in front). A starting point, not a drop-in: adapt the CONFIG block
# and build() for each project.
#
# App-side requirements this script relies on:
#   - every service logs "commit=<full sha>" once at startup, unbuffered
#     (Python: PYTHONUNBUFFERED=1 in the unit, or the line can sit in a buffer)
#   - the web app answers GET $HEALTH_URL with a body that contains the running commit sha
#   - every service in SERVICES is long-running (not Type=oneshot)
set -Eeuo pipefail

# ---- CONFIG -----------------------------------------------------------------
BRANCH="main"
SERVICES=(myapp-web myapp-worker)            # EVERY long-running process, not just the web app
UNIT_DIR="deploy/systemd"                    # unit files are versioned in the repo
HEALTH_URL="http://127.0.0.1:8001/healthz"   # loopback: the tunnel is the only public way in
HEALTH_TIMEOUT=15                            # seconds the web app gets to come up
STABLE_SECONDS=10                            # services must not restart within this window
REQUIRE_GREEN_CI=1                           # 1 = refuse to deploy untested changes (needs `gh`)
CI_WORKFLOW="ci.yml"                         # the workflow that runs the tests, not any workflow
CI_EXEMPT_PATHS=(README.md)                  # files that may change after the last green run
# -----------------------------------------------------------------------------

SELF="$(readlink -f "${BASH_SOURCE[0]}")"
cd "$(dirname "$SELF")"

DEPLOY_EPOCH="$(date +%s)"
PREV_COMMIT=""
NEW_COMMIT=""
STAGE="preflight"   # preflight -> updated (code pulled) -> restarted (services touched)

log() { printf '[deploy] %s\n' "$*"; }

build() {
  venv/bin/pip install --quiet -r requirements.txt
  # Rebuild compiled assets on EVERY deploy, never trust a committed build, e.g.:
  #   npx tailwindcss -i assets/input.css -o static/app.css --minify
  # Migrations go here and must be backward compatible with the previous commit,
  # otherwise the automatic rollback below restores code that no longer fits the schema:
  #   venv/bin/alembic upgrade head
}

install_units() {
  local changed=0 svc src dst
  for svc in "${SERVICES[@]}"; do
    src="$UNIT_DIR/$svc.service"
    dst="/etc/systemd/system/$svc.service"
    if ! cmp -s "$src" "$dst"; then
      sudo install -m 644 "$src" "$dst"
      changed=1
      log "installed updated $svc.service"
    fi
  done
  if (( changed )); then
    sudo systemctl daemon-reload
  fi
}

restart_services() {
  sudo systemctl restart "${SERVICES[@]}"
}

restore() {
  trap - ERR
  if [[ "$STAGE" == "preflight" ]]; then
    return 0
  fi
  log "restoring ${PREV_COMMIT:0:7}"
  git reset --hard --quiet "$PREV_COMMIT"   # safe: preflight required a clean tree
  build
  if [[ "$STAGE" == "restarted" ]]; then
    install_units
    restart_services
    log "rolled back to ${PREV_COMMIT:0:7}; confirm it is healthy before retrying"
  fi
}

fail() {
  # set -E also runs the ERR trap inside a failing $(...) subshell, before the parent
  # sees the failure; act only in the main shell, so it is reported and rolled back once.
  (( BASH_SUBSHELL == 0 )) || exit 1
  printf '[deploy] FAILED: %s\n' "$*" >&2
  restore
  exit 1
}
trap 'fail "line $LINENO: $BASH_COMMAND"' ERR

# ---- 1. Preflight -------------------------------------------------------------
# Capture before comparing: inside [[ ]] a failing git would be masked, and a masked
# `git status` would pass the clean check that makes the rollback's `git reset --hard` safe.
current_branch="$(git rev-parse --abbrev-ref HEAD)"
[[ "$current_branch" == "$BRANCH" ]] || fail "checkout is not on $BRANCH"
local_changes="$(git status --porcelain)"
[[ -z "$local_changes" ]] || fail "checkout has local changes; commit or discard them first"

PREV_COMMIT="$(git rev-parse HEAD)"
git fetch --quiet origin "$BRANCH"
TARGET="$(git rev-parse "origin/$BRANCH")"

# Only commits that exist on origin get deployed, so a commit made on the VM itself
# can never skip CI.
git merge-base --is-ancestor HEAD "$TARGET" || fail "checkout has commits that are not on origin/$BRANCH"

# CI gate: find the newest commit on which the test workflow passed on a push to BRANCH
# (not a pull request, whose branch name can collide), and refuse if anything
# changed after it apart from CI_EXEMPT_PATHS. This also refuses while CI is still running
# or after it failed, and it lets commits that only touch README.md through.
if (( REQUIRE_GREEN_CI )); then
  green="$(gh run list --workflow "$CI_WORKFLOW" --branch "$BRANCH" --event push --status success \
             --limit 1 --json headSha --jq '.[0].headSha // ""')"
  [[ -n "$green" ]] || fail "no successful $CI_WORKFLOW run on $BRANCH"
  git merge-base --is-ancestor "$green" "$TARGET" \
    || fail "last green commit ${green:0:7} is not in the history of origin/$BRANCH"
  changed="$(git diff --name-only --no-renames "$green" "$TARGET")"   # --no-renames: a rename lists both paths
  untested=()
  while IFS= read -r f; do
    if [[ -z "$f" ]]; then continue; fi
    exempt=0
    for p in "${CI_EXEMPT_PATHS[@]}"; do
      if [[ "$f" == "$p" ]]; then exempt=1; fi
    done
    if (( ! exempt )); then untested+=("$f"); fi
  done <<< "$changed"
  if (( ${#untested[@]} > 0 )); then
    fail "changed after the last green $CI_WORKFLOW run (${green:0:7}), CI still running or failed: ${untested[*]}"
  fi
fi

git merge --ff-only --quiet "origin/$BRANCH"
NEW_COMMIT="$(git rev-parse HEAD)"
STAGE="updated"
log "deploying ${PREV_COMMIT:0:7} -> ${NEW_COMMIT:0:7}"

# ---- 2. Build -----------------------------------------------------------------
build

# ---- 3. Units and restart -----------------------------------------------------
STAGE="restarted"
install_units
restart_services

# ---- 4. Verify ----------------------------------------------------------------
# 4a. Poll the web app until it serves the NEW commit. A single curl after a fixed
#     sleep reports false failures whenever startup is a little slow.
deadline=$(( SECONDS + HEALTH_TIMEOUT ))
until body="$(curl -fsS --max-time 2 "$HEALTH_URL" 2>/dev/null)" && [[ "$body" == *"$NEW_COMMIT"* ]]; do
  (( SECONDS < deadline )) || fail "$HEALTH_URL did not report ${NEW_COMMIT:0:7} within ${HEALTH_TIMEOUT}s"
  sleep 1
done
log "web app is serving ${NEW_COMMIT:0:7}"

# 4b. Every service must have started on the new commit, not just "restarted". Poll here
#     too: a worker can log its commit a moment after the web app is already up.
#     Capture the journal first, then match: `journalctl | grep -q` under pipefail
#     fails at random (SIGPIPE) even when the line is there.
deadline=$(( SECONDS + HEALTH_TIMEOUT ))
for svc in "${SERVICES[@]}"; do
  until logs="$(journalctl -u "$svc" --since "@$DEPLOY_EPOCH" --no-pager -o cat 2>&1)" \
        && [[ "$logs" == *"commit=$NEW_COMMIT"* ]]; do
    (( SECONDS < deadline )) || fail "$svc did not log commit=${NEW_COMMIT:0:7} within ${HEALTH_TIMEOUT}s"
    sleep 1
  done
done
log "all services started on ${NEW_COMMIT:0:7}"

# 4c. Nothing may crash-loop shortly after start (Restart=always hides that from is-active).
declare -A pid
for svc in "${SERVICES[@]}"; do
  pid[$svc]="$(systemctl show -p MainPID --value "$svc")"
done
sleep "$STABLE_SECONDS"
for svc in "${SERVICES[@]}"; do
  now="$(systemctl show -p MainPID --value "$svc")"
  [[ "$now" != "0" && "$now" == "${pid[$svc]}" ]] || fail "$svc stopped or restarted within ${STABLE_SECONDS}s"
done

trap - ERR
log "deploy complete: ${NEW_COMMIT:0:7}"
