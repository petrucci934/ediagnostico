require('dotenv').config({ quiet: true });
const fs = require('node:fs/promises');
const path = require('node:path');
const { Pool } = require('pg');
const catalogo = require('../data/yoyo-catalogo.json');
const { configuracaoBanco, raizMateriais } = require('../src/configHospedagem');
const { baixarVideosYoyo } = require('./baixar-videos-yoyo');

const db = new Pool(configuracaoBanco(process.env));

async function cadastrar() {
  const raiz = raizMateriais(process.env);
  if (process.argv.includes('--baixar')) await baixarVideosYoyo(raiz);
  const videos = await Promise.all(catalogo.videos.map(async ([modelo, titulo, arquivo]) => {
    const tamanho = (await fs.stat(path.join(raiz, 'videos', arquivo))).size;
    if (!tamanho) throw new Error(`Arquivo vazio: ${arquivo}`);
    return [modelo, titulo, `/videos/${arquivo}`, tamanho];
  }));
  const conexao = await db.connect();
  const sql = conexao.query.bind(conexao);

  try {
    await sql('BEGIN');
    await sql("SELECT pg_advisory_xact_lock(hashtext('ediagnostico:catalogo:yoyo-ev'))");
    if (!(await sql("SELECT to_regclass('public.biblioteca_arquivos') AS tabela")).rows[0].tabela) {
      await sql(await fs.readFile(path.join(__dirname, '../migrations/20261103_biblioteca_arquivos.sql'), 'utf8'));
    }
    await sql(`INSERT INTO manufacturers (name, website) VALUES ('YOYO EV', 'https://yoyoev.com.br/')
               ON CONFLICT (name) DO NOTHING`);
    const { id: fabricante } = (await sql("SELECT id FROM manufacturers WHERE name = 'YOYO EV'")).rows[0];

    for (const [modelo, tipo] of catalogo.modelos) {
      await sql('INSERT INTO vehicle_types (name) VALUES ($1) ON CONFLICT (name) DO NOTHING', [tipo]);
      await sql(`INSERT INTO vehicle_models (manufacturer_id, vehicle_type_id, model_name)
                 SELECT $1, id, $2 FROM vehicle_types WHERE name = $3
                 ON CONFLICT DO NOTHING`, [fabricante, modelo, tipo]);
    }

    for (const { modelo, titulo, url, codigos } of catalogo.falhas) {
      const { id: modeloId } = (await sql(
        'SELECT id FROM vehicle_models WHERE manufacturer_id = $1 AND model_name = $2 AND model_year IS NULL',
        [fabricante, modelo],
      )).rows[0];
      await sql(`INSERT INTO components (manufacturer_id, component_type, model_name)
                 VALUES ($1, 'Sistema do veículo', $2) ON CONFLICT DO NOTHING`, [fabricante, modelo]);
      const { id: componente } = (await sql(
        "SELECT id FROM components WHERE manufacturer_id = $1 AND component_type = 'Sistema do veículo' AND model_name = $2",
        [fabricante, modelo],
      )).rows[0];
      const fontes = await sql('SELECT id FROM technical_sources WHERE manufacturer_id = $1 AND title = $2 ORDER BY id LIMIT 1', [fabricante, titulo]);
      const fonte = fontes.rows[0]?.id ?? (await sql(
        'INSERT INTO technical_sources (manufacturer_id, title, source_url, notes) VALUES ($1, $2, $3, $4) RETURNING id',
        [fabricante, titulo, url, 'Material técnico fornecido para cadastro.'],
      )).rows[0].id;

      for (const [codigo, descricao, procedimento] of codigos) {
        const existentes = await sql('SELECT id FROM fault_codes WHERE component_id = $1 AND code = $2 ORDER BY id LIMIT 1', [componente, codigo]);
        const falha = existentes.rows[0]?.id ?? (await sql(
          'INSERT INTO fault_codes (component_id, code, description) VALUES ($1, $2, $3) RETURNING id',
          [componente, codigo, descricao],
        )).rows[0].id;
        await sql('INSERT INTO vehicle_model_fault_codes (vehicle_model_id, fault_code_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [modeloId, falha]);
        await sql('INSERT INTO fault_code_sources (fault_code_id, source_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [falha, fonte]);
        if (procedimento) {
          await sql('INSERT INTO fault_procedures (fault_code_id, step_number, instruction, source_id) VALUES ($1, 1, $2, $3) ON CONFLICT DO NOTHING', [falha, procedimento, fonte]);
        }
      }
    }

    for (const [modelo, titulo, caminho, tamanho] of videos) {
      await sql(`INSERT INTO biblioteca_arquivos (titulo, tipo, caminho, mime_type, tamanho_bytes, categoria, descricao)
                 VALUES ($1, 'video', $2, 'video/mp4', $3, 'Videoaulas', $4)
                 ON CONFLICT (caminho) DO NOTHING`,
      [`YOYO EV · ${modelo} · ${titulo}`, caminho, tamanho, `YOYO EV · ${modelo}`]);
    }
    await sql('COMMIT');
    console.log(`YOYO EV: ${catalogo.modelos.length} modelos, ${catalogo.falhas.reduce((total, grupo) => total + grupo.codigos.length, 0)} códigos e ${videos.length} vídeos cadastrados.`);
  } catch (erro) {
    await sql('ROLLBACK');
    throw erro;
  } finally {
    conexao.release();
  }
}

cadastrar().catch((erro) => { console.error(erro.message); process.exitCode = 1; }).finally(() => db.end());
