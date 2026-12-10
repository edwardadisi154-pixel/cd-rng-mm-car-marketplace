#!/usr/bin/env bash
# Runs the migration and the behaviour checks against a throwaway local
# Postgres 16 database (not Supabase). Usage: supabase/tests/run.sh [psql args]
# e.g. supabase/tests/run.sh -h localhost -p 5432 -U postgres
set -euo pipefail
dir="$(cd "$(dirname "$0")" && pwd)"
psql "$@" -q -c "drop database if exists car_marketplace_test" -c "create database car_marketplace_test"
psql "$@" -d car_marketplace_test -q -v ON_ERROR_STOP=1 \
  -f "$dir/00_supabase_stub.sql" -f "$dir/../migrations/0001_init.sql" -f "$dir/behaviour.sql"
