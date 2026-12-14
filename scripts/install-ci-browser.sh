#!/usr/bin/env bash
# GitHub-hosted Ubuntu runners: Playwright needs Ubuntu packages, not Microsoft's
# optional package feed. Disable only that feed for the lifetime of this command.
set -euo pipefail
case "${1:-}" in chromium|firefox|webkit) browser="$1";; *) echo "Unsupported browser" >&2; exit 2;; esac
backup="$(mktemp -d)"
restore() {
  for file in "$backup"/*; do
    [[ -f "$file" ]] || continue
    sudo mv -- "$file" "/etc/apt/sources.list.d/$(basename "$file")"
  done
  rmdir "$backup"
}
trap restore EXIT
for file in /etc/apt/sources.list.d/*.list /etc/apt/sources.list.d/*.sources; do
  [[ -f "$file" ]] || continue
  # Only disable dedicated Microsoft feed files, never mixed-source files.
  if grep -Eq 'https?://packages\.microsoft\.com/' "$file" &&
     ! grep -Eo 'https?://[^[:space:]\]]+' "$file" | grep -qvE '^https?://packages\.microsoft\.com/'; then
    echo "Temporarily disabling optional feed: $file"
    sudo mv -- "$file" "$backup/"
  fi
done
# Bound dependency installation independently of the browser test timeout.
# A slow but continuously transferring Ubuntu mirror will not trigger apt's
# normal connection timeout. Use the standard signed Ubuntu archive as a
# fallback on Azure runners; restore the original sources on exit.
timed_install() {
  local seconds="$1"; shift
  echo "Starting installation (limit ${seconds}s): $*"
  timeout --signal=TERM --kill-after=10s "${seconds}s" "$@"
}
# Run the dependency timeout with the same privileges as apt/dpkg. A
# user-owned timeout around npx cannot reliably terminate elevated children.
# Never delete package-manager locks or kill an unrelated package manager.
install_os_deps() {
  local seconds="$1"
  echo "Starting privileged OS dependency installation (limit ${seconds}s)"
  sudo -- env PATH="$PATH" timeout --signal=TERM --kill-after=10s "${seconds}s" ./node_modules/.bin/playwright install-deps "$browser"
}
wait_for_apt_locks() {
  local deadline=$((SECONDS + 30))
  local lock
  while :; do
    local busy=0
    for lock in /var/lib/dpkg/lock-frontend /var/lib/dpkg/lock /var/lib/apt/lists/lock /var/cache/apt/archives/lock; do
      if sudo fuser "$lock" >/dev/null 2>&1; then busy=1; fi
    done
    (( busy )) || return 0
    if (( SECONDS >= deadline )); then
      echo "::error::Package manager still holds a lock after the bounded cleanup interval."
      return 1
    fi
    sleep 2
  done
}
if ! install_os_deps 120; then
  echo "::warning::Browser OS dependency installation exceeded its budget or failed; attempting alternate Ubuntu archive."
  wait_for_apt_locks
  for file in /etc/apt/sources.list.d/*.list /etc/apt/sources.list.d/*.sources; do
    [[ -f "$file" ]] || continue
    if grep -Eq 'https?://azure\.archive\.ubuntu\.com/ubuntu' "$file"; then
      sudo cp -p -- "$file" "$backup/$(basename "$file")"
      sudo sed -i -E 's#(https?://)azure\.archive\.ubuntu\.com/ubuntu#\1archive.ubuntu.com/ubuntu#g' "$file"
    fi
  done
  install_os_deps 145
fi
if ! timed_install 75 npx playwright install "$browser"; then
  echo "::warning::Pinned browser download failed or timed out; retrying once."
  timed_install 60 npx playwright install "$browser"
fi
