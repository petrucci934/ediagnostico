BEGIN;
-- Mantém a chave inicial mesmo se o administrador mudar o e-mail.
CREATE FUNCTION chave_email_avaliacao(email text) RETURNS bytea
LANGUAGE sql IMMUTABLE STRICT AS $$
  SELECT sha256(convert_to(CASE WHEN split_part(e,'@',2) IN ('gmail.com','googlemail.com')
    THEN replace(split_part(split_part(e,'@',1),'+',1),'.','') || '@gmail.com'
    ELSE e END,'UTF8'))
  FROM (SELECT lower(trim(email)) AS e) normalizado
$$;

CREATE TABLE avaliacoes (
  oficina_id bigint PRIMARY KEY REFERENCES oficinas(id),
  email_inicial bytea UNIQUE NOT NULL
);
INSERT INTO avaliacoes(oficina_id,email_inicial)
SELECT DISTINCT ON (oficina_id) oficina_id,chave_email_avaliacao(email)
FROM usuarios WHERE perfil='admin' AND email IS NOT NULL
ORDER BY oficina_id,id
ON CONFLICT DO NOTHING;
CREATE TABLE aparelhos_avaliacao (
  chave bytea PRIMARY KEY,
  oficina_id bigint NOT NULL REFERENCES oficinas(id)
);
CREATE TABLE excecoes_avaliacao (
  email bytea PRIMARY KEY,
  autorizado_por bigint NOT NULL REFERENCES usuarios(id),
  expira_em timestamptz NOT NULL
);
COMMIT;
