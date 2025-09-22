#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is required to run this script" >&2
  exit 1
fi

echo "Starting Postgres (Docker Compose)..."
docker compose up -d postgres

echo "Installing dependencies with pnpm..."
pnpm install

echo "Applying Prisma migrations..."
pnpm --filter @flui/api prisma:migrate

echo "Generating Prisma Client..."
pnpm --filter @flui/api prisma:generate

echo "Seeding database..."
pnpm --filter @flui/api prisma:seed

echo "Starting API and Web apps..."
pnpm --filter @flui/api start:dev &
API_PID=$!

pnpm --filter @flui/web dev -- --port 3000 &
WEB_PID=$!

cleanup() {
  echo "Stopping services..."
  kill "$API_PID" "$WEB_PID" 2>/dev/null || true
  wait "$API_PID" "$WEB_PID" 2>/dev/null || true
}
trap cleanup EXIT

wait "$API_PID" "$WEB_PID"
