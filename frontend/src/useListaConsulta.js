import { useEffect, useState } from "react";
import { carregarListaConsulta } from "./listasConsulta.js";

export default function useListaConsulta(url, campo, nome) {
  const [estado, setEstado] = useState({
    itens: [],
    carregando: true,
    erro: "",
  });
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function carregar() {
      setEstado((atual) => ({ ...atual, carregando: true, erro: "" }));
      try {
        const itens = await carregarListaConsulta(url, campo, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted)
          setEstado({ itens, carregando: false, erro: "" });
      } catch {
        if (!controller.signal.aborted)
          setEstado((atual) => ({
            ...atual,
            carregando: false,
            erro: `Não foi possível carregar ${nome}. Confira sua conexão e tente novamente.`,
          }));
      }
    }
    carregar();
    return () => controller.abort();
  }, [url, campo, nome, tentativa]);
  return {
    ...estado,
    tentarNovamente: () => setTentativa((atual) => atual + 1),
  };
}
