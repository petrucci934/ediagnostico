#!/usr/bin/env bash
# Nunca usa a conexão da aplicação. Testa uma cópia do esquema com contas fictícias.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
export PATH="$(pg_config --bindir):$PATH"
unset PGHOSTADDR PGSERVICE PGDATABASE PGUSER PGPASSWORD PGOPTIONS
export PGHOST="$(mktemp -d /tmp/edi-restauracao.XXXXXXXX)" PGPORT=55484
export PGDATA="$PGHOST/base"
initdb --auth-local=trust --auth-host=reject --encoding=UTF8 --locale=C > "$PGHOST/init.log"
pg_ctl -l "$PGHOST/postgres.log" -o "-k $PGHOST -h '' -p $PGPORT" start
trap 'pg_ctl stop -m fast' EXIT
createdb origem
createdb recuperada
psql -Xq -v ON_ERROR_STOP=1 origem -f backend/schema.sql
psql -Xq -v ON_ERROR_STOP=1 origem <<'SQL'
INSERT INTO oficinas(nome) VALUES ('Oficina de teste');
INSERT INTO usuarios(oficina_id,nome,usuario,email,perfil,senha_hash)
VALUES(2,'Teste','teste','teste@example.invalid','admin','inutilizavel');
INSERT INTO avaliacoes VALUES(2,chave_email_avaliacao('teste@example.invalid'));
INSERT INTO aparelhos_avaliacao VALUES(sha256('teste'),2);
INSERT INTO excecoes_avaliacao VALUES(chave_email_avaliacao('outro@example.invalid'),1,now()+interval '1 hour');
SQL
pg_dump --no-owner --no-acl -Fc origem > "$PGHOST/teste.dump"
pg_restore --exit-on-error --no-owner --no-acl --single-transaction -d recuperada "$PGHOST/teste.dump"
for banco in origem recuperada; do
  pg_dump --no-owner --no-acl --data-only "$banco" | sed '/^\\restrict /d; /^\\unrestrict /d' > "$PGHOST/$banco.sql"
done
cmp "$PGHOST/origem.sql" "$PGHOST/recuperada.sql"
test "$(psql -XAt recuperada -c "SELECT count(*) FROM oficinas o JOIN usuarios u ON u.oficina_id=o.id JOIN avaliacoes a ON a.oficina_id=o.id JOIN aparelhos_avaliacao p ON p.oficina_id=o.id WHERE a.email_inicial=chave_email_avaliacao(u.email) AND o.vence_em-o.criada_em=interval '24 hours'")" = 1
echo "Recuperação conferida com dados fictícios."
