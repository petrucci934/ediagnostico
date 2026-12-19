if (
  !/^\/tmp\/edi-comercial\.[a-zA-Z0-9]{8}$/.test(process.cwd()) ||
  process.env.DB_HOST !== process.cwd() ||
  process.env.DB_NAME !== "comercial" ||
  process.env.DATABASE_URL ||
  process.env.PORT !== "0"
) {
  throw new Error(
    "Execute pelo script scripts/testar-comercializacao.sh em um banco temporário.",
  );
}
const { Pool } = require(__dirname + "/../backend/node_modules/pg");
const assert = require("node:assert/strict");
const db = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
});
const { once } = require("node:events");
const http = require("node:http");
let BASE;
// O servidor usa uma porta aleatória exclusiva e aceita apenas conexões locais.
let servidor;
const escutar = http.Server.prototype.listen;
http.Server.prototype.listen = function (porta, callback) {
  servidor = this;
  return escutar.call(this, 0, "127.0.0.1", callback);
};
require("../backend/src/server");
http.Server.prototype.listen = escutar;
const senha = "senha-teste-1234";
const pessoa = (usuario) => ({
  usuario,
  nome: usuario,
  email: usuario + "@example.org",
  senha,
});
const cadastro = (n) => ({
  aparelho: require("crypto").createHash("sha256").update(n).digest("hex"),
  oficina: { nome: n, endereco: "Rua da Oficina " + n },
  admin: pessoa("adm" + n),
  mecanico: pessoa("mec" + n),
});
async function api(
  url,
  token,
  body,
  status = 200,
  method = body ? "POST" : "GET",
) {
  const res = await fetch(BASE + url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(body),
  });
  assert.match(res.headers.get("cache-control") || "", /no-store/);
  const text = await res.text();
  assert.equal(res.status, status, url + " " + text.slice(0, 90));
  return text.startsWith("{") || text.startsWith("[") ? JSON.parse(text) : null;
}
async function verificar() {
  await once(servidor, "listening");
  BASE = "http://127.0.0.1:" + servidor.address().port + "/api/";

  await db.query(
    "insert into usuarios(oficina_id,nome,email,usuario,perfil,senha_hash) values(1,'Dono','dono@example.org','dono','admin',$1) on conflict do nothing",
    [
      await require(__dirname + "/../backend/node_modules/bcryptjs").hash(
        senha,
        10,
      ),
    ],
  );
  const login = async (login) =>
    (await api("auth/login", null, { login, senha })).token;
  assert.equal("banco" in await api("status"), false);
  const dono = await login("dono");
  const n = "a" + Date.now(),
    m = "b" + Date.now();
  const a = await api("oficinas", null, cadastro(n), 201);
  await api("oficinas", null, cadastro(m), 201);
  await api("oficinas", null, cadastro(n), 409);
  const t = await login("adm" + n),
    u = await login("adm" + m),
    v = await login("mec" + n);
  {
    const { cliente } = await api(
      "clientes",
      v,
      { nome: " Plácido Ricardo ", veiculo: "Bike 1" },
      201,
    );
    const url = "clientes/" + cliente.id + "/portal";
    const servico = { acao: "liberar", descricao: "Freios", concluido: true };
    await api(url, u, servico, 404);
    await api(url, v, { ...servico, concluido: false }, 400);
    const { acesso } = await api(url, v, servico);
    assert.match(acesso.usuario, /^PLA[0-9]{3}$/);
    assert.match(acesso.senha, /^[0-9]{8}$/);
    await api(url, t, servico, 409);
    const entrar = async (senha) =>
      (
        await api("auth/login", null, {
          login: "  " + acesso.usuario.toLowerCase() + "  ",
          senha,
        })
      ).token;
    const inicial = await entrar(acesso.senha);
    await api("portal", inicial, undefined, 403);
    await api("portal/senha", inicial, { senha: acesso.senha }, 400, "PUT");
    await api("portal/senha", inicial, { senha: "curta" }, 400, "PUT");
    await api("portal/senha", inicial, { senha }, 204, "PUT");
    await api("auth/acesso", inicial, undefined, 401);
    const clienteToken = await entrar(senha);
    assert.equal((await api("auth/acesso", clienteToken)).material, undefined);
    for (const rota of [
      "clientes",
      "atendimentos",
      "admin/mecanicos",
      "catalogo-oficina",
      "admin/whatsapp-cliente",
    ])
      await api(rota, clienteToken, undefined, 403);
    await api(url, clienteToken, servico, 403);
    await api(
      "admin/whatsapp-cliente",
      v,
      { numero: "11988887777" },
      403,
      "PUT",
    );
    await api(
      "admin/whatsapp-cliente",
      t,
      { numero: "(11) 98888-7777" },
      200,
      "PUT",
    );
    await api(url, t, { ...servico, acao: "registrar", descricao: "Revisão" });
    const segunda = await api(
      "admin/clientes",
      t,
      { nome: " Plácido Ricardo ", veiculo: "Bike 2" },
      201,
    );
    const rotaHistorico = "admin/clientes/" + cliente.id + "/historico";
    assert.deepEqual(
      (await api("admin/clientes/" + segunda.cliente.id + "/historico", t))
        .historico,
      [],
    );
    await api(rotaHistorico, u, undefined, 404);
    await api(rotaHistorico, v, undefined, 403);
    await api(rotaHistorico, clienteToken, undefined, 403);
    const outroCliente = await api(
      "clientes/" + segunda.cliente.id + "/portal",
      t,
      {
        ...servico,
        descricao: "Outro",
      },
    );
    assert.match(outroCliente.acesso.usuario, /^PLA[0-9]{3}$/);
    assert.notEqual(outroCliente.acesso.usuario, acesso.usuario);
    await api(
      "catalogo-oficina",
      v,
      {
        nome: "Teste de freios",
        tipo: "servico",
        preco: 85,
        maoDeObra: 50,
        materiais: 35,
      },
      201,
    );
    await api(
      "catalogo-oficina",
      v,
      { nome: "Peça interna", tipo: "peca", preco: 15 },
      201,
    );
    const portal = await api("portal", clienteToken);
    assert.equal(portal.itens.length, 1);
    assert.equal(Number(portal.itens[0].preco), 85);
    assert.equal(portal.itens[0].mao_de_obra, undefined);
    assert.equal(portal.itens[0].materiais, undefined);
    assert.equal(portal.cliente.whatsapp, "5511988887777");
    assert.equal(portal.cliente.endereco, "Rua da Oficina " + n);
    const lista = (await api("contato-mecanico", v)).mecanicos;
    assert.equal(lista.length, 1);
    const idMec = lista[0].id;
    const idOutro = (await api("contato-mecanico", u)).mecanicos[0].id;
    const rotaMec = "contato-mecanico/" + idMec;
    const numero = "11977776666";
    const contato = "portal/servicos/" + portal.historico[1].id + "/contato";
    const consultar = () => api(contato, clienteToken);
    assert.equal((await consultar()).direto, null);
    assert.equal((await consultar()).oficina, "5511988887777");
    await api("contato-mecanico", clienteToken, undefined, 403);
    await api(rotaMec, clienteToken, { numero, autorizado: true }, 403, "PUT");
    await api(rotaMec, u, { numero, autorizado: true }, 404, "PUT");
    await api(rotaMec, t, { numero: "", autorizado: true }, 400, "PUT");
    await api(rotaMec, t, { numero, autorizado: true }, 200, "PUT");
    assert.equal((await consultar()).direto, "5511977776666");
    const cadastroMec = (await api("admin/mecanicos", t)).mecanicos.find(
      (m) => m.id === idMec,
    );
    assert.equal(cadastroMec.contato_autorizado, true);
    assert.equal(cadastroMec.tem_whatsapp, true);
    await api(rotaMec, t, { numero, autorizado: false }, 200, "PUT");
    assert.equal((await consultar()).direto, null);
    await api(rotaMec, u, { numero }, 404, "PUT");
    await api("contato-mecanico/" + idOutro, v, { numero }, 403, "PUT");
    await api(rotaMec, v, { numero: "123", autorizado: true }, 400, "PUT");
    await api(rotaMec, t, { numero }, 200, "PUT");
    assert.equal((await consultar()).direto, null);
    await api(rotaMec, v, { numero, autorizado: true }, 200, "PUT");
    assert.equal((await consultar()).direto, "5511977776666");
    assert.equal((await consultar()).oficina, "5511988887777");
    const registro = { ...servico, acao: "registrar", mecanicoId: idOutro };
    await api(url, t, registro, 400);
    await api(url, v, registro, 403);
    await api(url, t, { ...registro, mecanicoId: idMec });
    const registros = (await api(rotaHistorico, t)).historico;
    assert.deepEqual(
      registros.map((s) => [s.descricao, s.mecanico, s.registrado_por]),
      [
        ["Freios", "mec" + n, "adm" + n],
        ["Revisão", null, "adm" + n],
        ["Freios", "mec" + n, "mec" + n],
      ],
    );
    assert(registros.every((s) => s.veiculo === "Bike 1" && s.criado_em));
    console.log(
      "OK histórico administrativo, responsáveis, homônimos e isolamento por oficina",
    );
    const recentes = (await api("portal", clienteToken)).historico;
    assert.deepEqual(
      recentes.map((s) => s.direto),
      [true, false, true],
    );
    const alheio = (
      await db.query("SELECT id FROM servicos_cliente WHERE cliente_id=$1", [
        segunda.cliente.id,
      ])
    ).rows[0].id;
    await api(
      "portal/servicos/" + alheio + "/contato",
      clienteToken,
      undefined,
      404,
    );
    await api(rotaMec, t, { numero: "11966665555" }, 200, "PUT");
    assert.equal((await consultar()).direto, null);
    await api(rotaMec, v, { numero, autorizado: true }, 200, "PUT");
    await api(rotaMec, v, { numero, autorizado: false }, 200, "PUT");
    assert.equal((await consultar()).direto, null);
    await api(rotaMec, v, { numero, autorizado: true }, 200, "PUT");
    await api(
      "admin/mecanicos",
      t,
      { ...pessoa("especial"), ativo: true },
      201,
    );
    const segundo = await login("especial");
    const idSegundo = (await api("contato-mecanico", segundo)).mecanicos[0].id;
    await api(
      "contato-mecanico/" + idSegundo,
      segundo,
      { numero: "21988887777", autorizado: true },
      200,
      "PUT",
    );
    await api(url, t, { ...registro, mecanicoId: idSegundo });
    const ultimo = (await api("portal", clienteToken)).historico[0];
    const linkSegundo = "portal/servicos/" + ultimo.id + "/contato";
    assert.equal(
      (await api(linkSegundo, clienteToken)).direto,
      "5521988887777",
    );
    assert.equal((await consultar()).direto, "5511977776666");
    await db.query("UPDATE usuarios SET ativo=false WHERE id=$1", [idSegundo]);
    assert.equal((await api(linkSegundo, clienteToken)).direto, null);
    await api("admin/mecanicos/" + idSegundo, t, undefined, 204, "DELETE");
    assert.equal(
      (await api(linkSegundo, clienteToken)).oficina,
      "5511988887777",
    );
    console.log(
      "OK contato por serviço, autorização, troca, dois mecânicos, isolamento e retorno à oficina",
    );
    assert.deepEqual(
      portal.historico.map((s) => s.descricao),
      ["Revisão", "Freios"],
    );
    const novaSenha = await api(url, v, { acao: "redefinir" });
    assert.equal(novaSenha.acesso.usuario, acesso.usuario);
    assert.match(novaSenha.acesso.senha, /^[0-9]{8}$/);
    await entrar(novaSenha.acesso.senha);
    console.log(
      "OK iniciais sem acento, homônimos, login normalizado, senha numérica e redefinição",
    );
    await api("portal", clienteToken, undefined, 401);
    await api(url, t, { acao: "suspender" });
    assert.equal(
      (await api("clientes", v)).clientes.find((c) => c.id === cliente.id)
        .acesso_ativo,
      false,
    );
    for (const id of [cliente.id, segunda.cliente.id])
      await api("clientes/" + id, t, undefined, 204, "DELETE");
    console.log(
      "OK portal, senha inicial, isolamento, WhatsApp, histórico, suspensão e exclusão",
    );
  }
  const outro = cadastro("outro");
  outro.aparelho = cadastro(n).aparelho;
  await api("oficinas", null, { ...outro, aparelho: null }, 400);
  await api("oficinas", null, outro, 409);
  const excecao = { email: outro.admin.email };
  await api("licencas/excecoes", t, excecao, 403);
  await api("licencas/excecoes", dono, excecao, 204);
  await api(
    "oficinas",
    null,
    { ...outro, mecanico: cadastro(n).mecanico },
    409,
  );
  await api("oficinas", null, outro, 201);
  assert.equal(
    (await db.query("select * from excecoes_avaliacao")).rowCount,
    0,
  );
  await api(
    "oficinas",
    null,
    { ...cadastro("extra"), aparelho: outro.aparelho },
    409,
  );
  const x = cadastro("xxx"),
    y = cadastro("yyy");
  x.admin.email = "a.bcd+1@gmail.com";
  y.admin.email = "abcd@googlemail.com";
  await api("oficinas", null, x, 201);
  await api("oficinas", null, y, 409);
  const corrida = await Promise.all(
    ["one", "two"].map(
      async (nome) =>
        (
          await fetch(BASE + "oficinas", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...cadastro(nome),
              aparelho: "b".repeat(64),
            }),
          })
        ).status,
    ),
  );
  assert.deepEqual(corrida.sort(), [201, 409]);
  console.log("OK aparelho, exceção, rollback, Gmail e concorrência");
  const preco = { centavos: 5990, anterior: 4990 };
  await api("assinatura", t, preco, 403, "PUT");
  await api("assinatura", dono, preco, 200, "PUT");
  await api("assinatura", dono, preco, 409, "PUT");
  const dados = await api("auth/acesso", v);
  assert.equal(dados.usuario.mensalidade, 5990);
  assert(dados.usuario.restante > 86300 && dados.usuario.restante <= 86400);
  await api("modelos", null, undefined, 401);
  await api("clientes", dados.material, undefined, 401);
  const arquivo = "biblioteca/arquivos/conteudo?material=";
  await api(arquivo + v, null, undefined, 401);
  await api(arquivo + dados.material, null, undefined, 400); // Sem caminho
  for (const rota of ["admin/clientes", "Admin/clientes", "admin/mecanicos", "licencas"])
    await api(rota, v, undefined, 403);
  await api("admin/clientes", t);
  await db.query(`INSERT INTO usuarios(oficina_id,nome,email,usuario,perfil,senha_hash)
    SELECT oficina_id,'Revisor','rev@example.org','rev','revisor',senha_hash
    FROM usuarios WHERE id=$1`, [dados.usuario.id]);
  const rev = await login("rev");
  await api("testes-tecnicos", rev);
  for (const rota of ["clientes","admin/clientes","atendimentos","catalogo-oficina","licencas"])
    await api(rota, rev, undefined, 403);
  await api("licencas", u, undefined, 403);
  const cliente = (await api("clientes", v, { nome: "Teste" }, 201)).cliente;
  assert.equal((await api("clientes", u)).clientes.length, 0);
  await api("clientes/" + cliente.id, u, { nome: "Outro" }, 404, "PUT");
  await api("clientes/" + cliente.id, u, undefined, 404, "DELETE");
  const mec = (await api("admin/mecanicos", t)).mecanicos[0];
  await api("admin/mecanicos/" + mec.id, u, undefined, 404, "DELETE");
  await api(
    "catalogo-oficina",
    v,
    { nome: "Troca", tipo: "servico", preco: 100 },
    201,
  );
  assert.equal((await api("catalogo-oficina", u)).itens.length, 0);
  await api(
    "atendimentos",
    v,
    {
      codigo_erro: "E1",
      fabricante: "A",
      modelo: "B",
      problema_relatado: "teste",
    },
    201,
  );
  assert.equal((await api("atendimentos", u)).atendimentos.length, 0);
  const item = (await api("catalogo-oficina", v)).itens[0];
  await api("catalogo-oficina/" + item.id, u, undefined, 404, "DELETE");
  const atendimento = (await api("atendimentos", v)).atendimentos[0];
  await api("atendimentos/" + atendimento.id + "/status", u, {status:"concluido"}, 404, "PATCH");
  assert.deepEqual((await api("atendimentos", t)).atendimentos[0], atendimento);
  assert.deepEqual((await api("catalogo-oficina", t)).itens[0], item);
  console.log("OK perfis, links de materiais e isolamento de atendimentos e catálogo");
  await db.query("update oficinas set vence_em=now() where id=$1", [a.id]);
  await api("clientes", v, undefined, 402);
  await api("auth/login", null, { login: "adm" + n, senha }, 402);
  const lic = (acao) => api("licencas/" + a.id, dono, { acao }, 200, "PATCH");
  await lic("renovar");
  assert.equal((await api("clientes", v)).clientes.length, 1);
  await lic("bloquear");
  await api("modelos", t, undefined, 402);
  await lic("desbloquear");
  await api("modelos", t);
  const jwt = require(__dirname + "/../backend/node_modules/jsonwebtoken");
  assert.equal(jwt.decode(dono).exp - jwt.decode(dono).iat, 3600);
  const segunda = await login("mec" + n);
  const crypto = require("node:crypto");
  async function emitirLink() {
    const token = crypto.randomBytes(32).toString("hex");
    await db.query(
      "INSERT INTO password_reset_tokens(usuario_id,token_hash,versao_sessao,expira_em) SELECT id,$2,versao_sessao,now()+interval '30 minutes' FROM usuarios WHERE id=$1",
      [mec.id, crypto.createHash("sha256").update(token).digest("hex")],
    );
    return token;
  }
  const anterior = await emitirLink();
  const perfil = { nome: mec.nome, email: mec.email, ativo: true };
  await api(
    "admin/mecanicos/" + mec.id,
    t,
    { ...perfil, senha: "curta" },
    400,
    "PUT",
  );
  await api(
    "admin/mecanicos/" + mec.id,
    t,
    { ...perfil, senha: "nova-senha-local-456" },
    200,
    "PUT",
  );
  for (const sessao of [v, segunda])
    await api("auth/acesso", sessao, undefined, 401);
  await api(
    "biblioteca/arquivos/conteudo?material=" + dados.material,
    null,
    undefined,
    401,
  );
  await api("auth/redefinir-senha", null, { token: anterior, senha }, 400);
  const nova = await emitirLink();
  await api("auth/redefinir-senha", null, { token: nova, senha }, 200);
  await api("auth/redefinir-senha", null, { token: nova, senha }, 400);
  const terceiro = await login("mec" + n);
  for (const ativo of [false, true])
    await api("admin/mecanicos/" + mec.id, t, { ...perfil, ativo }, 200, "PUT");
  await api("auth/acesso", terceiro, undefined, 401);
  await db.query(
    "UPDATE usuarios SET tentativas_login=5, janela_login=now()+interval '1 minute' WHERE id=$1",
    [mec.id],
  );
  for (const nome of [mec.usuario, mec.email])
    await api("auth/login", null, { login: nome, senha }, 429);
  await db.query(
    "UPDATE usuarios SET janela_login=now()-interval '1 second' WHERE id=$1",
    [mec.id],
  );
  await login("mec" + n);
  assert.equal(
    (
      await db.query("SELECT tentativas_login FROM usuarios WHERE id=$1", [
        mec.id,
      ])
    ).rows[0].tentativas_login,
    0,
  );
  console.log("OK revogação de sessões, links, reset, reativação e limite");
  const alvo = "licencas/" + a.id;
  await api(alvo, u, { nome:n }, 403, "DELETE");
  await api("licencas/1", dono, { nome:"Oficina original" }, 404, "DELETE");
  await api(alvo, dono, {nome:m}, 409, "DELETE");
  await api("auth/acesso", t);
  await api(alvo, dono, {nome:n}, 204, "DELETE");
  await api(alvo, dono, {nome:n}, 404, "DELETE");
  await api(alvo, dono, {acao:"renovar"}, 404, "PATCH");
  await api("auth/acesso", t, undefined, 401);
  await api("auth/acesso", u);
  assert(!(await api("licencas", dono)).some(o=>String(o.id)===String(a.id)));
  for(const tabela of ["usuarios","clientes","catalogo_oficina","atendimentos","servicos_cliente"]){
    assert.equal((await db.query("SELECT 1 FROM "+tabela+" WHERE oficina_id=$1",[a.id])).rowCount,0);
  }
  await api("oficinas",null,{...cadastro("outranova"),aparelho:cadastro(n).aparelho},409);
  await api("oficinas",null,{...cadastro(n),aparelho:cadastro("novoaparelho").aparelho},409);
  console.log("OK exclusão, proteção da original, isolamento e limite de avaliação");
  console.log("OK cadastro, 24h, isolamento, expiração, renovação e bloqueio");
}
verificar()
  .catch((erro) => {
    console.error(erro);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.end();
    servidor.close();
  });
