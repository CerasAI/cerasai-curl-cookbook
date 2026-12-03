#!/usr/bin/env bash
set -euo pipefail
BASE_URL="${CERASAI_BASE_URL:-https://api.cerasai.cloud/v1}"
BASE_URL="${BASE_URL%/}"
curl -sS "${BASE_URL}/models"
