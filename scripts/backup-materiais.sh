#!/usr/bin/env bash
# Copia os arquivos locais, sem incluir senhas, sessões ou dados do PostgreSQL.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
mkdir -p backups
pasta=$(mktemp -d backups/materiais-XXXXXXXX)
arquivo="$pasta/materiais.tar"
for dir in frontend/public/videos frontend/public/images backend/data; do
  test -n "$(find "$dir" -type f -print -quit)" || { echo "Pasta vazia: $dir" >&2; exit 1; }
done
tar -cf "$arquivo.parcial" frontend/public backend/data
tar --compare --file="$arquivo.parcial"
mv "$arquivo.parcial" "$arquivo"
(cd "$pasta" && sha256sum materiais.tar > SHA256SUMS && sha256sum -c SHA256SUMS)
echo "Cópia verificada em $pasta"
