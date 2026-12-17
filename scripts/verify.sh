#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APP_DIR="$ROOT/app"

if [[ ! -f "$APP_DIR/package.json" ]]; then
  echo "[FAIL] No existe app/package.json" >&2
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "[FAIL] npm no está instalado" >&2
  exit 1
fi

cd "$APP_DIR"
npm test
npm run build
npm run test:e2e
