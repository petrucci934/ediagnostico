# Backup e recuperação local

Execute na raiz do projeto com PostgreSQL 16, Node e dependências do backend instalados. Mantenha os materiais sem alterações durante a cópia.

```bash
bash scripts/backup-local.sh
bash scripts/backup-materiais.sh
```

Guarde os dois diretórios informados. O primeiro contém o banco local ediagnostico, o manifesto das tabelas e os resumos SHA-256. O segundo contém frontend/public e backend/data. Os dois backups são independentes. O banco é lido em uma transação consistente. A rotina recusa DATABASE_URL no backend/.env e usa 127.0.0.1.

## Conferir uma cópia existente

Substitua os caminhos pelos diretórios de uma cópia confiável. Um dump pode executar SQL. Os resumos detectam corrupção acidental e não autenticam a origem.

```bash
bash scripts/backup-local.sh verificar backups/local-DATA-SUFIXO
(cd backups/materiais-SUFIXO && sha256sum -c SHA256SUMS)
```

A verificação restaura o banco em uma instância temporária sem rede, compara a contagem e o conteúdo das tabelas e remove a instância ao terminar. Em caso de erro, preserve a origem e teste uma cópia anterior.

## Recuperação permanente em ambiente separado

Com o PostgreSQL local em funcionamento e credenciais locais autorizadas, execute em um terminal Bash. Use um nome novo. Se o banco já existir, interrompa a operação.

```bash
set -e
export PGHOST=127.0.0.1 PGPORT=5432
unset PGHOSTADDR PGSERVICE
destino="edi_recuperado_$(date +%Y%m%d%H%M%S)"
createdb "$destino"
pg_restore --single-transaction --exit-on-error --no-owner --no-acl -d "$destino" backups/local-DATA-SUFIXO/banco.dump
pasta=$(mktemp -d)
tar -xf backups/materiais-SUFIXO/materiais.tar -C "$pasta"
echo "$destino $pasta"
```

Confira oficinas, licenças, históricos e materiais em uma instância isolada da aplicação, com envios de e-mail e tarefas periódicas desligados. Antes de qualquer troca, preserve o banco atual, reconcilie alterações posteriores ao backup, invalide sessões e links antigos e revise a fila de e-mails. Reconfigure usuários e permissões do PostgreSQL separadamente. A troca do banco ativo é manual.

## Proteção

As cópias contêm dados pessoais e hashes de senhas. Ficam fora do Git, sem criptografia própria. Guarde outra cópia criptografada fora do computador e mantenha as chaves separadas. Preserve configurações e segredos em cofre separado. Dados exclusivos do navegador ou celular ficam fora do backup. Não há agendamento ou exclusão automática.
