// Usado apenas pelo lançador descartável. Nenhum módulo da aplicação importa este arquivo.
const env = process.env;
if (
  !/^\/tmp\/edi-demo\.[a-zA-Z0-9]{8}$/.test(process.cwd()) ||
  env.DB_HOST !== process.cwd() ||
  env.DB_NAME !== "demonstracao" ||
  env.DATABASE_URL ||
  env.PORT !== "0" ||
  env.SUPER_ADMIN_ID !== "1"
) {
  throw Error("Execute bash scripts/demonstracao-local.sh");
}
const http = require("node:http");
const { once } = require("node:events");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { createRequire } = require("node:module");
const { randomBytes } = require("node:crypto");
const frontend = resolve(__dirname, "../../frontend");
const web = createRequire(frontend + "/package.json");
const backend = createRequire(resolve(__dirname, "../../backend/package.json"));
const db = new (backend("pg").Pool)({
  host: env.DB_HOST,
  port: Number(env.DB_PORT),
  database: env.DB_NAME,
  user: env.DB_USER,
});
const porta = ["5187","5196","5197"].includes(env.DEMO_PORT) ? Number(env.DEMO_PORT) : 5186;
const origem = "http://127.0.0.1:" + porta;
const caixa = [];
// Apenas este processo usa a caixa de saída em memória, sem conexão SMTP.
Object.assign(env, {
  EMAIL_OFICINAS: "true",
  EMAIL_TRANSPORTE: "smtp",
  FRONTEND_URL: origem,
  CORS_ORIGINS: origem,
  SMTP_HOST: "localhost.invalid",
  SMTP_PORT: "465",
  SMTP_USER: "bezerraseverino223@gmail.com",
  SMTP_PASS: "somente-simulacao",
});
backend("nodemailer").createTransport = () => ({
  async sendMail({ to, subject, text }) {
    caixa.unshift({ to, subject, text });
    caixa.length = Math.min(caixa.length, 50);
  },
});
const senha = randomBytes(20).toString("hex");
const instancia = randomBytes(12).toString("hex");
async function iniciar() {
  await db.query(
    readFileSync(
      resolve(
        __dirname,
        "../../backend/migrations/20261218_email_oficinas.sql",
      ),
      "utf8",
    ),
  );
  const hash = await backend("bcryptjs").hash(senha, 10);
  const existente = await db.query(
    "UPDATE usuarios SET senha_hash=$1 WHERE id=1 AND oficina_id=1 AND usuario='superdemo' AND perfil='admin'",
    [hash],
  );
  if (!existente.rowCount) {
    await db.query(
      "INSERT INTO usuarios(oficina_id,nome,email,usuario,perfil,senha_hash) VALUES (1,'Administrador de teste','demo@example.org','superdemo','admin',$1)",
      [hash],
    );
  }
  // Mesma inicialização do teste de comercialização, restrita ao loopback.
  let api;
  const escutar = http.Server.prototype.listen;
  try {
    http.Server.prototype.listen = function (_porta, callback) {
      api = this;
      return escutar.call(this, 0, "127.0.0.1", callback);
    };
    backend("./src/server");
  } finally {
    http.Server.prototype.listen = escutar;
  }
  await once(api, "listening");
  const destino = "http://127.0.0.1:" + api.address().port;
  const { createServer } = await import(web.resolve("vite"));
  const react = (await import(web.resolve("@vitejs/plugin-react"))).default;
  const interfaceLocal = await createServer({
    root: frontend,
    configFile: false,
    envDir: process.cwd(),
    cacheDir: process.cwd() + "/cache",
    server: {
      host: "127.0.0.1",
      port: porta,
      strictPort: true,
      cors: false,
      proxy: { "/api": { target: destino, changeOrigin: true } },
    },
    resolve: {
      alias: { "@capacitor/core": resolve(__dirname, "aparelho.js") },
    },
    plugins: [
      react(),
      {
        name: "demonstracao-local",
        transformIndexHtml() {
          return [
            {
              tag: "script",
              attrs: { type: "module", src: "/demo/painel.js" },
              injectTo: "body",
            },
          ];
        },
        configureServer(server) {
          server.middlewares.use(async (req, res, next) => {
            if (req.headers.host !== "127.0.0.1:" + porta)
              return res.writeHead(403).end();
            if (!req.url.startsWith("/demo/")) return next();
            res.setHeader("Cache-Control", "no-store");
            if (req.url === "/demo/painel.js") {
              res.setHeader("Content-Type", "text/javascript");
              return res.end(
                "const instancia='" +
                  instancia +
                  "';\n" +
                  readFileSync(__dirname + "/painel.js", "utf8"),
              );
            }
            if (
              req.method !== "POST" ||
              req.headers.origin !== origem ||
              req.headers["x-demo"] !== instancia
            )
              return res.writeHead(403).end();
            try {
              if (req.url === "/demo/emails") {
                res.setHeader("Content-Type", "application/json");
                return res.end(JSON.stringify(caixa));
              }
              if (req.url === "/demo/gestor") {
                const r = await fetch(destino + "/api/auth/login", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ login: "superdemo", senha }),
                });
                if (!r.ok) return res.writeHead(r.status).end();
                return res.end(
                  JSON.stringify({ token: (await r.json()).token }),
                );
              }
              if (req.url === "/demo/vencer" || req.url === "/demo/aviso") {
                const r = await fetch(destino + "/api/auth/acesso", {
                  headers: { authorization: req.headers.authorization || "" },
                });
                if (!r.ok) return res.writeHead(403).end();
                const { usuario } = await r.json();
                if (usuario.perfil !== "admin" || usuario.plano !== "avaliacao")
                  return res.writeHead(403).end();
                if (req.url === "/demo/aviso") {
                  const aviso = await db.query(
                    "UPDATE oficinas SET vence_em=least(vence_em,now()+interval '2 hours') WHERE id=$1 AND plano='avaliacao' AND NOT bloqueada AND vence_em>now()",
                    [usuario.oficina_id],
                  );
                  if (!aviso.rowCount) return res.writeHead(409).end();
                  await backend("./src/emailsOficina").processar(db);
                  return res.writeHead(204).end();
                }
                const alteracao = await db.query(
                  "UPDATE oficinas SET vence_em=now()-interval '1 second' WHERE id=$1 AND plano='avaliacao' AND vence_em>now() AND NOT bloqueada",
                  [usuario.oficina_id],
                );
                return res.writeHead(alteracao.rowCount ? 204 : 409).end();
              }
              res.writeHead(404).end();
            } catch {
              res.writeHead(500).end();
            }
          });
        },
      },
    ],
  });
  await interfaceLocal.listen();
  console.log("Demonstração local em " + origem + " • Ctrl+C para encerrar.");
}
iniciar().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
