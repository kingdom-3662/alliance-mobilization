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
retry() {
  local attempt
  for attempt in 1 2 3; do
    if "$@"; then return 0; fi
    if [[ "$attempt" == 3 ]]; then return 1; fi
    echo "Installation attempt $attempt failed; retrying" >&2
    sleep "$((attempt * 5))"
  done
}
retry npx playwright install-deps "$browser"
retry npx playwright install "$browser"
