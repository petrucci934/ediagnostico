const jwt = require("jsonwebtoken");

// O navegador externo não usa o identificador da WebView. Só o link de
// material assinado pode informar a versão em seu lugar. A autenticação
// seguinte ainda confere a sessão, o usuário e a licença no banco.
function materialCompativel(req, minima, segredo = process.env.JWT_SECRET) {
  if (req.path !== "/api/biblioteca/arquivos/conteudo" ||
      !["GET", "HEAD"].includes(req.method) || req.headers.authorization ||
      typeof req.query.material !== "string") return false;
  try {
    const dados = jwt.verify(req.query.material, segredo, { algorithms: ["HS256"] });
    return dados.uso === "material" && Number.isInteger(dados.apk) &&
      dados.apk >= minima && Number.isInteger(dados.exp);
  } catch {
    return false;
  }
}

// A versão indica compatibilidade. A autenticação e a licença continuam obrigatórias.
function versao(req) {
  const codigo = /(?:^|\s)EDiagnostico\/([1-9]\d{0,8})(?:\s|$)/.exec(req.headers["user-agent"] || "");
  return codigo ? Number(codigo[1]) : 1;
}

function linkSeguro(valor) {
  if (!valor) return "";
  if (typeof valor !== "string" || valor.length > 2048) return null;
  try {
    const url = new URL(valor);
    if (url.protocol !== "https:" || url.username || url.password || url.href.length > 2048) return null;
    return url.href;
  } catch {
    return null;
  }
}

function registrarVersao(app, db, autenticar) {
  app.use(async (req, res, next) => {
    if (!/^\/api\//i.test(req.path) || req.method === "OPTIONS" ||
        ["/api/status", "/api/auth/redefinir-senha"].includes(req.path)) return next();
    const instalada = versao(req);
    const { rows: [politica] } = await db.query("SELECT minima,link FROM politica_apk WHERE id");
    const { minima, link } = politica;
    if (instalada < minima && !materialCompativel(req, minima)) {
      return res.set("Cache-Control", "no-store").status(426).json({
        erro: "Atualização obrigatória. Instale a versão atualizada do E-Diagnóstico. " + link,
        instalada, minima, link,
      });
    }
    req.versaoApk = { instalada, minima, link };
    next();
  });
  app.get("/api/versao", (req, res) => {
    res.set("Cache-Control", "no-store").json(req.versaoApk);
  });
  app.put("/api/versao", autenticar, async (req, res) => {
    if (!req.usuario.superAdmin) return res.sendStatus(403);
    const { instalada } = req.versaoApk;
    const minima = req.body?.minima;
    const link = linkSeguro(req.body?.link);
    if (!Number.isInteger(minima) || minima < 1 || minima > instalada ||
        link === null || (minima > 1 && !link)) {
      return res.status(400).json({ erro: "Confira a versão mínima e o link HTTPS de atualização." });
    }
    const resultado = await db.query(
      "UPDATE politica_apk SET minima=$1,link=$2 WHERE id AND minima<=$3 RETURNING minima,link",
      [minima, link, instalada],
    );
    if (!resultado.rowCount) return res.sendStatus(409);
    res.set("Cache-Control", "no-store").json({ instalada, minima, link });
  });
}
module.exports = { registrarVersao, versao, linkSeguro, materialCompativel };
