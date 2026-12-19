BEGIN;
CREATE TABLE IF NOT EXISTS codigos_oficina (
  email_hash bytea PRIMARY KEY,
  codigo_hash bytea NOT NULL,
  criado_em timestamptz NOT NULL DEFAULT now(),
  tentativas integer NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS emails_oficina (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  oficina_id bigint NOT NULL REFERENCES oficinas(id),
  tipo text NOT NULL CHECK (tipo IN ('boas_vindas','aviso','pagamento')),
  vencimento timestamptz NOT NULL,
  proxima timestamptz NOT NULL DEFAULT now(),
  tentativas integer NOT NULL DEFAULT 0,
  enviado_em timestamptz,
  UNIQUE(oficina_id,tipo,vencimento)
);
CREATE INDEX IF NOT EXISTS emails_oficina_pendentes ON emails_oficina(proxima) WHERE enviado_em IS NULL;
COMMIT;
