#!/usr/bin/env bash
# Instância descartável. A API nunca lê o .env da oficina.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
raiz="$PWD"
export PATH="$(pg_config --bindir):$PATH"
unset PGHOSTADDR PGSERVICE PGDATABASE PGUSER PGPASSWORD PGOPTIONS DATABASE_URL
export PGHOST="$(mktemp -d /tmp/edi-demo.XXXXXXXX)" PGPORT=55486
export PGDATA="$PGHOST/base"
initdb --auth-local=trust --auth-host=reject --encoding=UTF8 --locale=C > "$PGHOST/init.log"
pg_ctl -l "$PGHOST/postgres.log" -o "-k $PGHOST -h '' -p $PGPORT" start
trap 'pg_ctl stop -m fast' EXIT
createdb demonstracao
psql -Xq -v ON_ERROR_STOP=1 demonstracao -f backend/schema.sql
cd "$PGHOST"
env -i PATH="$PATH" HOME="$PGHOST" DB_HOST="$PGHOST" DB_PORT="$PGPORT" DB_NAME=demonstracao DB_USER="$(whoami)" \
  DEMO_PORT="${DEMO_PORT:-5186}" SUPER_ADMIN_ID=1 JWT_SECRET="$(openssl rand -hex 32)" PORT=0 CORS_ORIGINS=http://127.0.0.1:5186 \
  node "$raiz/scripts/demonstracao/servidor.cjs"
