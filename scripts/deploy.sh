#!/usr/bin/env bash
# Build the site and mirror out/ to DreamHost over SFTP.
#
#   DEPLOY_HOST=<your-sftp-host> scripts/deploy.sh
#
# Optional: DEPLOY_USER (default <sftp-user>), DEPLOY_DIR (default
# markdown.goreythings.com, relative to the SFTP login directory), DEPLOY_PORT.
# Requires lftp (Fedora: sudo dnf install lftp). lftp prompts for the SFTP
# password. Connect once with `sftp $DEPLOY_USER@$DEPLOY_HOST` beforehand so the
# server's host key is already trusted.
#
# Why a mirror: the build's chunk filenames are content hashes, so index.html
# and _next/ must be uploaded together and completely, and stale chunks should
# be removed. A partial drag-and-drop upload leaves index.html pointing at
# chunks that aren't on the server (blank page, 404s).
set -euo pipefail

: "${DEPLOY_HOST:?Set DEPLOY_HOST to your DreamHost SFTP host}"
DEPLOY_USER="${DEPLOY_USER:-<sftp-user>}"
DEPLOY_DIR="${DEPLOY_DIR:-markdown.goreythings.com}"
DEPLOY_PORT="${DEPLOY_PORT:-22}"

cd "$(dirname "$0")/.."

command -v lftp >/dev/null || { echo "lftp not found (Fedora: sudo dnf install lftp)" >&2; exit 1; }

rm -rf out
npm run build

# Refuse to deploy an .htaccess that would make the site public: the deployed
# .htaccess replaces the server's, so it must carry the Basic Auth config.
if ! grep -q "AuthType Basic" out/.htaccess 2>/dev/null; then
  echo "out/.htaccess is missing or has no Basic Auth — refusing to deploy a public site." >&2
  exit 1
fi

echo "Mirroring out/ -> ${DEPLOY_USER}@${DEPLOY_HOST}:${DEPLOY_DIR}/"
# --delete removes files no longer in the build (old hashed chunks).
# .htpasswd exists only on the server: excluded files are neither uploaded nor
# deleted, so the password file is left untouched.
lftp -u "$DEPLOY_USER" -p "$DEPLOY_PORT" "sftp://${DEPLOY_HOST}" <<LFTP
set cmd:fail-exit yes
mirror --reverse --delete --verbose --exclude-glob .htpasswd out/ ${DEPLOY_DIR}/
bye
LFTP

echo
echo "Deployed. Quick check (expect 200 for the manifest, 401 for the page):"
echo "  curl -sI https://markdown.goreythings.com/site.webmanifest | head -1"
echo "  curl -sI https://markdown.goreythings.com/ | head -1"
