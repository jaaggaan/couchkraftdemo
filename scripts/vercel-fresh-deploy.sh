#!/usr/bin/env bash
# One-off: link a new Vercel project and sync env from repo-root .env (gitignored).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ ! -f .env ]]; then
  echo "Missing .env in project root." >&2
  exit 1
fi

set -a
# shellcheck disable=SC1091
source .env
set +a

export VITE_SUPABASE_URL="${VITE_SUPABASE_URL:-$SUPABASE_URL}"
if [[ -z "${VITE_SUPABASE_ANON_KEY:-}" ]]; then
  echo "Add VITE_SUPABASE_ANON_KEY to .env or export before running." >&2
  exit 1
fi

PROJECT_NAME="${VERCEL_NEW_PROJECT_NAME:-couchkraftdemo-live}"
VC="npx vercel"

echo "Linking Vercel project: $PROJECT_NAME"
$VC link --yes --project "$PROJECT_NAME" 2>/dev/null || $VC link --yes --project "$PROJECT_NAME"

upsert_env() {
  local key="$1" value="$2"
  $VC env rm "$key" production --yes 2>/dev/null || true
  $VC env rm "$key" preview --yes 2>/dev/null || true
  printf '%s' "$value" | $VC env add "$key" production --yes
  printf '%s' "$value" | $VC env add "$key" preview --yes
}

for key in SUPABASE_URL SUPABASE_SERVICE_ROLE_KEY COUCHKRAFT_AUTH_SECRET COUCHKRAFT_DEMO_LOGIN_ENABLED VITE_SUPABASE_URL VITE_SUPABASE_ANON_KEY; do
  val="${!key:-}"
  if [[ -z "$val" ]]; then
    echo "Skip empty $key"
    continue
  fi
  echo "Setting $key on Vercel..."
  upsert_env "$key" "$val"
done

echo "Deploying production..."
$VC deploy --prod --yes