#!/usr/bin/env bash
set -euo pipefail
: "${CERASAI_API_KEY:?Set CERASAI_API_KEY first}"
BASE_URL="${CERASAI_BASE_URL:-https://api.cerasai.cloud/v1}"
BASE_URL="${BASE_URL%/}"

curl -sS -N "${BASE_URL}/chat/completions" \
  -H "Authorization: Bearer ${CERASAI_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "zai-org/GLM-5.3-Flash",
    "messages": [{"role": "user", "content": "Stream a haiku about fast inference."}],
    "stream": true,
    "stream_options": {"include_usage": true},
    "max_tokens": 256
  }'
