BEGIN;
SET LOCAL lock_timeout = '3s';
ALTER TABLE oficinas ADD COLUMN whatsapp_cliente varchar(13);
ALTER TABLE clientes ADD UNIQUE (id, oficina_id);
ALTER TABLE usuarios
  DROP CONSTRAINT usuarios_perfil_check,
  ADD COLUMN cliente_id bigint UNIQUE,
  ALTER COLUMN email DROP NOT NULL,
  ADD CHECK (perfil IN ('mecanico','revisor','admin','cliente')),
  ADD CHECK ((perfil='cliente') = (cliente_id IS NOT NULL)),
  ADD CHECK (perfil='cliente' OR email IS NOT NULL),
  ADD FOREIGN KEY (cliente_id,oficina_id) REFERENCES clientes(id,oficina_id) ON DELETE CASCADE;
CREATE TABLE servicos_cliente (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cliente_id bigint NOT NULL,
  oficina_id bigint NOT NULL,
  profissional_id bigint NOT NULL,
  descricao varchar(300) NOT NULL CHECK (length(trim(descricao))>0),
  veiculo varchar(180),
  criado_em timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (cliente_id,oficina_id) REFERENCES clientes(id,oficina_id) ON DELETE CASCADE
);
CREATE INDEX ON servicos_cliente(cliente_id,id DESC);
COMMIT;
