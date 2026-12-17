module.exports = function registrarPagina(app) {
  for (const [rota, arquivo] of [
    ["/redefinir-senha", "senha.html"],
    ["/redefinir-senha.css", "senha.css"],
    ["/redefinir-senha.js", "senha.js"],
  ]) {
    app.get(rota, (_req, res) => {
      res.set({
        "Content-Security-Policy":
          "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
        "Referrer-Policy": "no-referrer",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex, nofollow",
        "Cache-Control": "no-store",
      });
      res.sendFile(arquivo, { root: __dirname, cacheControl: false });
    });
  }
};
