import { useState } from "react";
import IconeWhatsApp from "./IconeWhatsApp";
import { linkModelo } from "./pedidoModelo";

export default function PedidoModelo({
  suporte,
  marca = "",
  busca = "",
  aberto = false,
}) {
  const [nome, editar] = useState("");
  const [observacao, escrever] = useState("");
  const modelo = busca.trim() || nome.trim();
  const principal = import.meta.env.VITE_WHATSAPP_MODELOS || suporte;
  const link = linkModelo(principal, marca, modelo, observacao);
  const conteudo = (
    <>
      {!busca.trim() && (
        <label>
          Modelo que você procura
          <input
            type="text"
            maxLength={100}
            value={nome}
            placeholder={
              marca ? "Digite o modelo" : "Digite a marca e o modelo"
            }
            onChange={(e) => editar(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.preventDefault();
            }}
          />
        </label>
      )}
      <label>
        Mensagem para o suporte
        <textarea
          rows={3}
          maxLength={600}
          placeholder="Inclua outras informações sobre o veículo (opcional)"
          value={observacao}
          onChange={(e) => escrever(e.target.value)}
        />
      </label>
      {!principal ? (
        <p>O contato do suporte está indisponível no momento.</p>
      ) : !link ? (
        <p>Informe o modelo para preparar a mensagem.</p>
      ) : (
        <>
          <p>
            No WhatsApp, anexe fotos da etiqueta da controladora e do motor com
            as inscrições legíveis. Se possível, inclua uma foto do veículo inteiro.
          </p>
          <a href={link} target="_blank" rel="noreferrer">
            <IconeWhatsApp /> Abrir WhatsApp principal
          </a>
        </>
      )}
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
