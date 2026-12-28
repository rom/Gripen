#!/usr/bin/env bash
# Gets and renews a Let's Encrypt certificate for Gripen with certbot.
#
# Usage: sudo scripts/letsencrypt.sh -d game.example.com -m you@example.com [-w WEBROOT] [-t DIR] [-s]
#   -d DOMAIN  host name, repeatable
#   -m EMAIL   address for expiry notices
#   -w DIR     webroot. Run gripen with -redirect-port 80 -acme-webroot DIR and
#              renewals need no downtime. Without -w port 80 must be free.
#   -t DIR     where the certificate is put (default /etc/gripen/tls)
#   -s         staging environment, for trying it out
set -euo pipefail
domains=() email= webroot= target=/etc/gripen/tls staging=()
while getopts "d:m:w:t:sh" o; do
  case "$o" in
    d) domains+=("$OPTARG") ;; m) email=$OPTARG ;; w) webroot=$OPTARG ;; t) target=$OPTARG ;; s) staging=(--staging) ;;
    *) sed -n '2,12p' "$0"; exit 1 ;;
  esac
done
[ ${#domains[@]} -gt 0 ] && [ -n "$email" ] || { sed -n '2,12p' "$0"; exit 1; }
for d in "${domains[@]}"; do [[ $d =~ ^([A-Za-z0-9-]+\.)+[A-Za-z]{2,63}$ ]] || { echo "invalid domain: $d" >&2; exit 1; }; done
[[ $target =~ ^/[A-Za-z0-9._/-]+$ ]] || { echo "-t must be a plain absolute path" >&2; exit 1; }
[ "$(id -u)" -eq 0 ] || { echo "run as root" >&2; exit 1; }
command -v certbot >/dev/null || { echo "certbot is required: apt install certbot, or dnf install certbot" >&2; exit 1; }

install -d -m 0755 /etc/letsencrypt/renewal-hooks/deploy
hook=/etc/letsencrypt/renewal-hooks/deploy/gripen.sh
cat > "$hook" <<HOOK
#!/bin/sh
# written by gripen's scripts/letsencrypt.sh; runs after every renewal
set -eu
[ "\${RENEWED_LINEAGE:-}" = "/etc/letsencrypt/live/${domains[0]}" ] || exit 0
g=root; getent group gripen >/dev/null 2>&1 && g=gripen
install -d -m 0750 -g "\$g" "$target"
install -m 0644 "\$RENEWED_LINEAGE/fullchain.pem" "$target/fullchain.pem.new"
install -m 0640 -g "\$g" "\$RENEWED_LINEAGE/privkey.pem" "$target/privkey.pem.new"
mv -f "$target/fullchain.pem.new" "$target/fullchain.pem"
mv -f "$target/privkey.pem.new" "$target/privkey.pem"
command -v restorecon >/dev/null 2>&1 && restorecon -R "$target" || true
HOOK
chmod 755 "$hook"

args=(certonly --non-interactive --agree-tos -m "$email" --key-type ecdsa --cert-name "${domains[0]}" "${staging[@]}")
for d in "${domains[@]}"; do args+=(-d "$d"); done
if [ -n "$webroot" ]; then mkdir -p "$webroot"; args+=(--webroot -w "$webroot"); else args+=(--standalone); fi
certbot "${args[@]}"
RENEWED_LINEAGE=/etc/letsencrypt/live/${domains[0]} "$hook"
echo "Installed in $target. Gripen picks up renewed files by itself."
echo "Set in /etc/gripen/gripen.json: \"tlsCert\": \"$target/fullchain.pem\", \"tlsKey\": \"$target/privkey.pem\""
