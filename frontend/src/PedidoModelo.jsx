import { useState } from "react";
import { linkModelo } from "./pedidoModelo";

export default function PedidoModelo({ suporte, marca = "", busca = "", aberto = false }) {
  const [nome, editar] = useState("");
  const modelo = busca.trim() || nome.trim();
  const link = linkModelo(suporte, marca, modelo);
  const conteudo = (
    <>
      {!busca.trim() && (
        <label>Modelo que você procura
          <input type="text" maxLength={100} value={nome} placeholder="Digite a marca e o modelo"
            onChange={e => editar(e.target.value)} onKeyDown={e => { if (e.key === "Enter") e.preventDefault(); }} />
        </label>
      )}
      <p>Informe a marca e o modelo. No WhatsApp, anexe fotos da etiqueta da controladora e do motor com as inscrições visíveis. Se possível, inclua uma foto do veículo inteiro.</p>
      <p>Nossa equipe vai analisar o pedido de inclusão no catálogo.</p>
      {link && <a href={link} target="_blank" rel="noreferrer">Solicitar inclusão pelo WhatsApp</a>}
      {!suporte && <p>O contato da oficina com o suporte está indisponível no momento.</p>}
    </>
  );
  return aberto ? (
    <section className="pedido-modelo">
      <strong>Não encontrou seu modelo?</strong>
      {conteudo}
    </section>
  ) : (
    <details className="pedido-modelo">
      <summary>Não encontrou seu modelo?</summary>
      {conteudo}
    </details>
  );
}
