#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
export PATH="$(pg_config --bindir):$PATH"
for nome in ${!PG@}; do unset "$nome"; done
unset DATABASE_URL
if [[ $# == 0 ]]; then
  mkdir -p backups
  pasta=$(mktemp -d "backups/local-$(date +%Y%m%d-%H%M%S)-XXXXXXXX")
  echo "Cópia local em $pasta"
  node backend/scripts/backup-local.cjs copiar "$pasta"
  (cd "$pasta" && sha256sum banco.dump tabelas.json > SHA256SUMS)
elif [[ $# == 2 && $1 == verificar ]]; then
  pasta=$2
else
  echo "Uso: bash scripts/backup-local.sh [verificar backups/local-...]" >&2
  exit 2
fi
(cd "$pasta" && sha256sum -c SHA256SUMS)
export PGHOST="$(mktemp -d /tmp/edi-verificar.XXXXXXXX)" PGPORT=55486
[[ $PGHOST == /tmp/edi-verificar.???????? ]]
export PGDATA="$PGHOST/base"
limpar() {
  if [[ -f "$PGDATA/postmaster.pid" ]]; then pg_ctl stop -m fast || return 1; fi
  rm -rf -- "$PGHOST"
}
trap limpar EXIT
initdb --auth-local=trust --auth-host=reject --encoding=UTF8 --locale=C > "$PGHOST/init.log"
pg_ctl -l "$PGHOST/postgres.log" -o "-k $PGHOST -h '' -p $PGPORT" start
createdb recuperada
pg_restore --single-transaction --exit-on-error --no-owner --no-acl -d recuperada "$pasta/banco.dump"
node backend/scripts/backup-local.cjs verificar "$pasta"
echo "Recuperação verificada em banco descartável."
