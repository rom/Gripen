#!/usr/bin/env bash
# Builds and installs the SELinux module. Needs selinux-policy-devel and
# policycoreutils-python-utils. Usage: sudo deploy/selinux/build.sh [PORT]
set -euo pipefail
cd "$(dirname "$0")"
port=${1:-8080}
[[ $port =~ ^[0-9]+$ ]] || { echo "invalid port" >&2; exit 1; }
make -f /usr/share/selinux/devel/Makefile gripen.pp
semodule -i gripen.pp
# 8080 already has a type that the module accepts; other ports get our own
semanage port -l | grep -Eq "\\b$port\\b" || semanage port -a -t gripen_port_t -p tcp "$port"
restorecon -Rv /usr/local/bin/gripen /etc/gripen /var/lib/gripen
echo "Done. Restart with: systemctl restart gripen"
