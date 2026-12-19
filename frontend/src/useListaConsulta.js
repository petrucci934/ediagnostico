import { useEffect, useRef, useState } from "react";
import { carregarListaConsulta } from "./listasConsulta.js";

export default function useListaConsulta(url, campo, nome, ativo = true) {
  const [estado, setEstado] = useState({
    itens: [],
    carregando: true,
    erro: "",
  });
  const concluida = useRef(null);
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    if (!ativo) return;
    // Reutilize apenas o resultado concluído nesta instância e nesta tentativa.
    const ultima = concluida.current;
    if (ultima?.url === url && ultima.campo === campo && ultima.tentativa === tentativa) return;
    concluida.current = null;
    const controller = new AbortController();
    async function carregar() {
      setEstado((atual) => ({ ...atual, carregando: true, erro: "" }));
      try {
        const itens = await carregarListaConsulta(url, campo, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          concluida.current = { url, campo, tentativa };
          setEstado({ itens, carregando: false, erro: "" });
        }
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
  }, [url, campo, nome, tentativa, ativo]);
  return {
    ...estado,
    tentarNovamente: () => setTentativa((atual) => atual + 1),
  };
}
