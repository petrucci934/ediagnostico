const fs = require('node:fs/promises');
const { createReadStream, createWriteStream } = require('node:fs');
const { createHash } = require('node:crypto');
const path = require('node:path');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');

const origem = 'https://github.com/petrucci934/ediagnostico/releases/download/midia-yoyo-ev-v1';
const videos = {
  'v03-desbloqueio.mp4': '7bcf9e053925095a552c2eabf4ca6256236f181d81cd1c89673afd641c725386',
  'v03-montagem.mp4': '6c535f0aca37b776c0cccb00c0e4d4ab893abaafa4b7d121a2187ad414e81890',
  'v06-desbloqueio.mp4': '52826582b5a4720883a4a3719f532d5c7f2db0d2a58be0f15dc924ddba20d94f',
};

async function conferirHash(arquivo, esperado) {
  const hash = createHash('sha256');
  try {
    for await (const bloco of createReadStream(arquivo)) hash.update(bloco);
  } catch (erro) {
    if (erro.code === 'ENOENT') return false;
    throw erro;
  }
  return hash.digest('hex') === esperado;
}

async function baixarVideosYoyo(raiz) {
  const pasta = path.join(raiz, 'videos');
  await fs.mkdir(pasta, { recursive: true });
  for (const [nome, hash] of Object.entries(videos)) {
    const arquivo = path.join(pasta, nome);
    if (await conferirHash(arquivo, hash)) continue;
    const temporario = arquivo + '.download';
    try {
      const resposta = await fetch(`${origem}/${nome}`, { signal: AbortSignal.timeout(180000) });
      if (!resposta.ok || !resposta.body) throw new Error(`Download de ${nome}: HTTP ${resposta.status}`);
      await pipeline(Readable.fromWeb(resposta.body), createWriteStream(temporario));
      if (!(await conferirHash(temporario, hash))) throw new Error(`Arquivo inválido: ${nome}`);
      await fs.rename(temporario, arquivo);
      console.log(`Vídeo preparado: ${nome}`);
    } finally {
      await fs.rm(temporario, { force: true });
    }
  }
}

module.exports = { baixarVideosYoyo };
