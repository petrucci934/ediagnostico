BEGIN;
SET LOCAL lock_timeout = '3s';
ALTER TABLE usuarios
  ADD COLUMN versao_sessao integer NOT NULL DEFAULT 1,
  ADD COLUMN tentativas_login integer NOT NULL DEFAULT 0,
  ADD COLUMN janela_login timestamptz;
ALTER TABLE password_reset_tokens ADD COLUMN versao_sessao integer;

-- Aplica a mesma revogação aos scripts de manutenção e às rotas da API.
CREATE FUNCTION invalidar_sessoes_usuario() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (NEW.senha_hash, NEW.ativo, NEW.perfil, NEW.oficina_id, NEW.email, NEW.usuario)
    IS DISTINCT FROM
     (OLD.senha_hash, OLD.ativo, OLD.perfil, OLD.oficina_id, OLD.email, OLD.usuario) THEN
    NEW.versao_sessao := OLD.versao_sessao + 1;
    NEW.tentativas_login := 0;
    NEW.janela_login := NULL;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER revogar_sessoes BEFORE UPDATE OF senha_hash, ativo, perfil, oficina_id, email, usuario
  ON usuarios FOR EACH ROW EXECUTE FUNCTION invalidar_sessoes_usuario();
COMMIT;
