BEGIN;
SET LOCAL lock_timeout = '3s';
ALTER TABLE usuarios
  ADD COLUMN whatsapp_profissional varchar(13),
  ADD COLUMN contato_autorizado boolean NOT NULL DEFAULT false,
  ADD CHECK (NOT contato_autorizado OR (perfil='mecanico' AND whatsapp_profissional IS NOT NULL));
-- Preserva quem registrou o serviço mesmo quando o responsável é outra pessoa.
ALTER TABLE servicos_cliente ADD COLUMN mecanico_id bigint REFERENCES usuarios(id) ON DELETE SET NULL;
UPDATE servicos_cliente s SET mecanico_id=u.id FROM usuarios u
WHERE s.profissional_id=u.id AND s.oficina_id=u.oficina_id AND u.perfil='mecanico';
COMMIT;
