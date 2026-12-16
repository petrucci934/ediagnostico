BEGIN;
CREATE TABLE oficinas (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome VARCHAR(160) NOT NULL,
  cnpj VARCHAR(14) UNIQUE,
  telefone VARCHAR(40),
  endereco VARCHAR(250),
  logo TEXT,
  criada_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  vence_em TIMESTAMPTZ DEFAULT now() + interval '120 hours',
  plano TEXT NOT NULL DEFAULT 'avaliacao' CHECK (plano IN ('original','avaliacao','mensal')),
  bloqueada BOOLEAN NOT NULL DEFAULT false,
  CHECK ((plano = 'original') = (vence_em IS NULL))
);
CREATE UNIQUE INDEX oficina_original ON oficinas(plano) WHERE plano='original';
INSERT INTO oficinas(nome, plano, vence_em) VALUES ('Oficina original','original',NULL);
-- O valor temporário só atribui à oficina original os registros anteriores.
DO $$
DECLARE tabela text;
BEGIN
  FOREACH tabela IN ARRAY ARRAY['usuarios','clientes','atendimentos','catalogo_oficina','whatsapp_contatos','technical_tests']
  LOOP
    EXECUTE format('ALTER TABLE %I ADD COLUMN oficina_id bigint NOT NULL DEFAULT 1 REFERENCES oficinas(id)', tabela);
    EXECUTE format('ALTER TABLE %I ALTER COLUMN oficina_id DROP DEFAULT', tabela);
    EXECUTE format('CREATE INDEX ON %I (oficina_id)', tabela);
  END LOOP;
END $$;
ALTER TABLE whatsapp_contatos DROP CONSTRAINT IF EXISTS whatsapp_contatos_telefone_key;
ALTER TABLE whatsapp_contatos ADD UNIQUE (oficina_id,telefone);
COMMIT;
