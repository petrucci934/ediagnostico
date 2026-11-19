export default function EstadoListaConsulta({
  id,
  carregando,
  erro,
  nome,
  tentarNovamente,
}) {
  if (carregando)
    return (
      <p className="consulta-lista-status" id={id} role="status">
        Carregando {nome}...
      </p>
    );
  if (!erro) return null;
  return (
    <div className="consulta-lista-erro" id={id}>
      <p role="alert">{erro}</p>
      <button type="button" onClick={tentarNovamente}>
        Tentar carregar {nome} novamente
      </button>
      <p>
        Você pode consultar pelo código sem selecionar fabricante ou modelo.
      </p>
    </div>
  );
}
