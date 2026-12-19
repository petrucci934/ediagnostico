#!/usr/bin/env bash
# Testa a API real com dados descartáveis, sem carregar as credenciais do projeto.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
raiz="$PWD"
export PATH="$(pg_config --bindir):$PATH"
unset PGHOSTADDR PGSERVICE PGDATABASE PGUSER PGPASSWORD PGOPTIONS DATABASE_URL
export PGHOST="$(mktemp -d /tmp/edi-comercial.XXXXXXXX)" PGPORT=55485
export PGDATA="$PGHOST/base"
initdb --auth-local=trust --auth-host=reject --encoding=UTF8 --locale=C > "$PGHOST/init.log"
pg_ctl -l "$PGHOST/postgres.log" -o "-k $PGHOST -h '' -p $PGPORT" start
trap 'pg_ctl stop -m fast' EXIT
createdb comercial
psql -Xq -v ON_ERROR_STOP=1 comercial -f backend/schema.sql
createdb emails
psql -Xq -v ON_ERROR_STOP=1 emails -f backend/schema.sql
cd "$PGHOST"
env -i PATH="$PATH" DB_HOST="$PGHOST" DB_PORT="$PGPORT" DB_NAME=emails DB_USER="$(whoami)" \
  SUPER_ADMIN_ID=1 JWT_SECRET="$(openssl rand -hex 32)" PORT=0 \
  node "$raiz/scripts/emails-comerciais.cjs"
env -i PATH="$PATH" DB_HOST="$PGHOST" DB_PORT="$PGPORT" DB_NAME=comercial DB_USER="$(whoami)" \
  SUPER_ADMIN_ID=1 JWT_SECRET="$(openssl rand -hex 32)" PORT=0 \
  node "$raiz/scripts/comercializacao.cjs"
