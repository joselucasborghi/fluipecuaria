#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "Stopping services and Docker containers..."
if command -v docker >/dev/null 2>&1; then
  docker compose down
fi
