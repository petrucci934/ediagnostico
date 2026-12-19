import { useEffect, useRef, useState } from "react";
import { MapPin, Navigation } from "lucide-react";
import {
  consultarCep,
  camposEndereco,
  gravarEndereco,
  lerEndereco,
  linhasEndereco,
} from "./enderecoOficina";
import "./EnderecoOficina.css";

const estados =
  "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(
    " ",
  );
export default function EnderecoOficina({ valor, alterar }) {
  const d = lerEndereco(valor);
  const [aviso, avisar] = useState("");
  const pendente = useRef(null);
  const entrada = useRef(null);
  useEffect(() => () => pendente.current?.controle.abort(), []);

  async function buscar(endereco) {
    const controle = new AbortController();
    const pedido = { controle, endereco, editados: new Set() };
    pendente.current = pedido;
    entrada.current.setCustomValidity("Aguarde a consulta do CEP.");
    avisar("Buscando endereço…");
    const timer = setTimeout(() => controle.abort(), 7000);
    try {
      const dados = await consultarCep(endereco.cep, controle.signal);
      if (pendente.current !== pedido || controle.signal.aborted) return;
      if (!dados) {
        avisar(
          "CEP não encontrado. Confira o CEP ou preencha o endereço manualmente.",
        );
        return;
      }
      const atualizado = { ...pedido.endereco };
      for (const [campo, valor] of Object.entries(dados)) {
        if (!pedido.editados.has(campo)) atualizado[campo] = valor;
      }
      alterar("endereco", gravarEndereco(atualizado));
      avisar(
        !dados.rua || !dados.bairro
          ? "Confira o endereço e complete os campos que faltam."
          : "Endereço encontrado. Informe o número e, se houver, o complemento.",
      );
    } catch {
      if (pendente.current === pedido && entrada.current)
        avisar(
          "Não foi possível consultar o CEP. Preencha o endereço manualmente.",
        );
    } finally {
      clearTimeout(timer);
      if (pendente.current === pedido) {
        pendente.current = null;
        entrada.current?.setCustomValidity("");
      }
    }
  }
  function editar(k, v) {
    if (k === "cep")
      v = v
        .replace(/\D/g, "")
        .slice(0, 8)
        .replace(/^(\d{5})(\d+)/, "$1-$2");
    const endereco = { ...d, [k]: v };
    if (k === "cep") {
      if (v === d.cep) return;
      pendente.current?.controle.abort();
      pendente.current = null;
      entrada.current.setCustomValidity("");
      avisar("");
      if (d.cep?.length === 9) {
        for (const campo of ["rua", "bairro", "cidade", "uf"])
          delete endereco[campo];
      }
      if (v.length === 9) buscar(endereco);
    } else if (pendente.current) {
      pendente.current.endereco = endereco;
      pendente.current.editados.add(k);
    }
    alterar("endereco", gravarEndereco(endereco));
  }
  return (
    <section className="endereco-oficina" aria-label="Endereço da oficina">
      <h3>
        <MapPin size={18} aria-hidden="true" /> Endereço da oficina
      </h3>
      <p>Digite o CEP para buscar o endereço. O cliente poderá abrir o mapa.</p>
      {aviso && <p role="status">{aviso}</p>}
      {["cep", "rua", "numero", "complemento", "bairro", "cidade", "uf"].map(
        (k) => (
          <label key={k} className={"end-" + k}>
            {k === "rua" ? "Rua ou avenida" : camposEndereco[k]}
            {k === "uf" ? (
              <select
                value={d.uf || ""}
                onChange={(e) => editar(k, e.target.value)}
              >
                <option value="">UF</option>
                {estados.map((uf) => (
                  <option key={uf}>{uf}</option>
                ))}
              </select>
            ) : (
              <input
                ref={k === "cep" ? entrada : undefined}
                value={d[k] || ""}
                onChange={(e) => editar(k, e.target.value)}
                inputMode={k === "cep" ? "numeric" : undefined}
                pattern={k === "cep" ? "[0-9]{5}-[0-9]{3}" : undefined}
                maxLength={k === "rua" ? 250 : k === "cep" ? 9 : 60}
                placeholder={
                  {
                    cep: "00000-000",
                    numero: "Nº ou S/N",
                    complemento: "Loja, sala ou bloco (opcional)",
                  }[k]
                }
              />
            )}
          </label>
        ),
      )}
      {valor?.length > 250 && (
        <p role="alert">
          Abrevie o endereço em {valor.length - 250} caracteres para salvar.
        </p>
      )}
    </section>
  );
}

export function LocalizacaoOficina({ valor }) {
  if (!valor?.trim()) return null;
  const destino = linhasEndereco(valor, true).join(", ");
  return (
    <section className="local-oficina">
      <h2>
        <MapPin size={18} aria-hidden="true" /> Endereço da oficina
      </h2>
      <address>
        {linhasEndereco(valor).map((linha, i) => (
          <div key={i}>{linha}</div>
        ))}
      </address>
      {destino && (
        <a
          target="_blank"
          rel="noopener noreferrer"
          href={
            "https://www.google.com/maps/search/?api=1&query=" +
            encodeURIComponent(destino + ", Brasil")
          }
        >
          <Navigation size={16} aria-hidden="true" /> Abrir no Google Maps
        </a>
      )}
    </section>
  );
}
