#!/usr/bin/env bash
set -euo pipefail
: "${CERASAI_API_KEY:?Set CERASAI_API_KEY first}"
BASE_URL="${CERASAI_BASE_URL:-https://api.cerasai.cloud/v1}"
BASE_URL="${BASE_URL%/}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

curl -sS "${BASE_URL}/chat/completions" \
  -H "Authorization: Bearer ${CERASAI_API_KEY}" \
  -H "Content-Type: application/json" \
  -d @"${SCRIPT_DIR}/../payloads/chat-completion.json"
