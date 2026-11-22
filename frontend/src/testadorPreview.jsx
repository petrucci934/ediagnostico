import "./index.css";
import "./App";
import { Bike } from "lucide-react";
import { createRoot } from "react-dom/client";
import TestadorVirtual from "./TestadorVirtual";
// Entrada de desenvolvimento: não participa do build de produção do Vite.
if (import.meta.env.DEV) {
  createRoot(document.getElementById("root")).render(
    <main className="pagina">
      <header className="tv-preview-marca">
        <Bike size={42} aria-hidden="true" />
        <strong>E-Diagnóstico</strong>
      </header>
      <section className="tc-pagina">
        <a className="tv-preview-voltar" href="/">
          Trilha do Conhecimento
        </a>
        <h1>Testador virtual de motor e controladora</h1>
        <TestadorVirtual />
      </section>
    </main>,
  );
}
