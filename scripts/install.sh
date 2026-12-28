#!/usr/bin/env bash
# Installs Gripen as a hardened systemd service.
# Usage: sudo scripts/install.sh [--uninstall]     (after "make build")
set -euo pipefail
cd "$(dirname "$0")/.."
[ "$(id -u)" -eq 0 ] || { echo "run as root" >&2; exit 1; }
if [ "${1:-}" = --uninstall ]; then
  systemctl disable --now gripen.service 2>/dev/null || true
  rm -f /etc/systemd/system/gripen.service /usr/local/bin/gripen
  systemctl daemon-reload
  echo "Removed. Kept: /etc/gripen and the high scores in /var/lib/gripen."
  exit 0
fi
[ -x bin/gripen ] || { echo "bin/gripen is missing: run make build first" >&2; exit 1; }
getent passwd gripen >/dev/null || useradd --system --home-dir /var/lib/gripen --no-create-home --shell /usr/sbin/nologin gripen
install -m 0755 bin/gripen /usr/local/bin/gripen
install -d -m 0750 -g gripen /etc/gripen
[ -e /etc/gripen/gripen.json ] || install -m 0640 -g gripen deploy/gripen.json /etc/gripen/gripen.json
install -m 0644 deploy/systemd/gripen.service /etc/systemd/system/gripen.service
command -v restorecon >/dev/null 2>&1 && restorecon -R /usr/local/bin/gripen /etc/gripen || true
systemctl daemon-reload
systemctl enable --now gripen.service
systemctl --no-pager --lines=5 status gripen.service
