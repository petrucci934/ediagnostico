// A chave antiga pertence à instalação anterior ao cadastro de oficinas.
export function chaveOficina(chave, usuario) {
  if (usuario?.plano === "original") return chave;
  return usuario?.oficina_id ? chave + ":oficina:" + usuario.oficina_id : null;
}
