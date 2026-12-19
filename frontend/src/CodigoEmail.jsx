import { caixaSimulada } from "./caixaSimulada";

export default function CodigoEmail({ valor, alterar }) {
  return (
    <>
      <label>
        Código de 6 dígitos
        <input
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          pattern="[0-9]{6}"
          value={valor || ""}
          onChange={(e) => alterar(e.target.value.replace(/\D/g, "").slice(0, 6))}
        />
      </label>
      {caixaSimulada() && (
        <button type="button" onClick={() => window.abrirEmailsDemo()}>
          Abrir e-mails de teste
        </button>
      )}
    </>
  );
}
