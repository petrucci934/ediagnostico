CREATE TABLE vehicle_types (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE manufacturers (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    website TEXT
);

CREATE TABLE vehicle_models (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    manufacturer_id BIGINT NOT NULL
        REFERENCES manufacturers(id),
    vehicle_type_id BIGINT NOT NULL
        REFERENCES vehicle_types(id),
    model_name VARCHAR(120) NOT NULL,
    model_year SMALLINT,
    nominal_voltage NUMERIC(6,2),
    UNIQUE NULLS NOT DISTINCT
        (manufacturer_id, vehicle_type_id, model_name, model_year)
);

CREATE TABLE components (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    manufacturer_id BIGINT REFERENCES manufacturers(id),
    component_type VARCHAR(40) NOT NULL,
    model_name VARCHAR(120),
    UNIQUE NULLS NOT DISTINCT
        (manufacturer_id, component_type, model_name)
);

CREATE TABLE fault_codes (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    component_id BIGINT REFERENCES components(id),
    code VARCHAR(40) NOT NULL,
    description TEXT NOT NULL,
    severity VARCHAR(20) NOT NULL DEFAULT 'unknown',
    verification_status VARCHAR(20)
        NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE technical_sources (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    manufacturer_id BIGINT REFERENCES manufacturers(id),
    title TEXT NOT NULL,
    document_version VARCHAR(80),
    source_url TEXT,
    accessed_at DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT
);

CREATE TABLE fault_code_sources (
    fault_code_id BIGINT NOT NULL
        REFERENCES fault_codes(id) ON DELETE CASCADE,
    source_id BIGINT NOT NULL
        REFERENCES technical_sources(id),
    page_reference VARCHAR(100),
    evidence_notes TEXT,
    PRIMARY KEY (fault_code_id, source_id)
);

CREATE TABLE fault_procedures (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    fault_code_id BIGINT NOT NULL
        REFERENCES fault_codes(id) ON DELETE CASCADE,
    step_number SMALLINT NOT NULL,
    instruction TEXT NOT NULL,
    safety_warning TEXT,
    source_id BIGINT REFERENCES technical_sources(id),
    UNIQUE (fault_code_id, step_number)
);

CREATE INDEX idx_fault_codes_code ON fault_codes(code);
CREATE INDEX idx_vehicle_models_name ON vehicle_models(model_name);

INSERT INTO vehicle_types (name)
VALUES
    ('Bicicleta elétrica'),
    ('Moto elétrica'),
    ('Scooter elétrica')
ON CONFLICT (name) DO NOTHING;

CREATE TABLE fault_code_images (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    fault_code_id BIGINT NOT NULL
        REFERENCES fault_codes(id) ON DELETE CASCADE,
    image_path TEXT NOT NULL,
    caption TEXT,
    page_reference VARCHAR(100),
    source_id BIGINT REFERENCES technical_sources(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_fault_code_images_fault_code_id
    ON fault_code_images(fault_code_id);

-- Relação entre modelos e códigos aplicáveis.
CREATE TABLE vehicle_model_fault_codes (
    vehicle_model_id BIGINT NOT NULL
        REFERENCES vehicle_models(id) ON DELETE CASCADE,
    fault_code_id BIGINT NOT NULL
        REFERENCES fault_codes(id) ON DELETE CASCADE,
    verification_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    applicability_notes TEXT,
    PRIMARY KEY (vehicle_model_id, fault_code_id)
);

CREATE TABLE usuarios (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome VARCHAR(160) NOT NULL,
    email VARCHAR(254) NOT NULL,
    usuario VARCHAR(80),
    senha_hash TEXT NOT NULL,
    perfil VARCHAR(20) NOT NULL
        CHECK (perfil IN ('mecanico', 'revisor', 'admin')),
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    deve_trocar_credenciais BOOLEAN NOT NULL DEFAULT FALSE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX idx_usuarios_email_lower
    ON usuarios (LOWER(email));

CREATE UNIQUE INDEX idx_usuarios_usuario_lower
    ON usuarios (LOWER(usuario)) WHERE usuario IS NOT NULL;

CREATE TABLE clientes (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome VARCHAR(160) NOT NULL,
    telefone VARCHAR(40),
    email VARCHAR(254),
    veiculo VARCHAR(180),
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE atendimentos (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo_erro VARCHAR(40) NOT NULL,
    fabricante VARCHAR(120) NOT NULL,
    modelo VARCHAR(120) NOT NULL,
    problema_relatado TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'aberto'
        CHECK (status IN ('aberto', 'em_andamento', 'concluido')),
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_atendimentos_criado_em
    ON atendimentos (criado_em DESC);

CREATE TABLE technical_tests (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    vehicle_model_id BIGINT NOT NULL
        REFERENCES vehicle_models(id),
    fault_code_id BIGINT NOT NULL
        REFERENCES fault_codes(id),
    test_date TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    test_conditions TEXT,
    procedure_performed TEXT NOT NULL,
    observed_result TEXT NOT NULL,
    outcome VARCHAR(30) NOT NULL DEFAULT 'inconclusivo'
        CHECK (outcome IN ('confirmado_no_teste', 'nao_reproduzido', 'inconclusivo')),
    evidence_notes TEXT,
    evidence_url TEXT,
    validation_status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (validation_status IN ('pending', 'under_review', 'accepted', 'rejected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_technical_tests_model
    ON technical_tests (vehicle_model_id);
CREATE INDEX idx_technical_tests_fault_code
    ON technical_tests (fault_code_id);
CREATE INDEX idx_technical_tests_date
    ON technical_tests (test_date DESC);

CREATE TABLE technical_test_reviews (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    technical_test_id BIGINT NOT NULL
        REFERENCES technical_tests(id) ON DELETE CASCADE,
    reviewer_id BIGINT NOT NULL
        REFERENCES usuarios(id),
    decision VARCHAR(20) NOT NULL
        CHECK (decision IN ('accepted', 'rejected')),
    justification TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_technical_test_reviews_test
    ON technical_test_reviews (technical_test_id, id DESC);
BEGIN;
CREATE TABLE IF NOT EXISTS catalogo_oficina (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome VARCHAR(160) NOT NULL,
    tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('servico', 'peca')),
    categoria VARCHAR(180),
    preco NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (preco >= 0),
    mao_de_obra NUMERIC(12,2) CHECK (mao_de_obra >= 0),
    materiais NUMERIC(12,2) CHECK (materiais >= 0),
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE catalogo_oficina
    ADD COLUMN IF NOT EXISTS mao_de_obra NUMERIC(12,2) CHECK (mao_de_obra >= 0),
    ADD COLUMN IF NOT EXISTS materiais NUMERIC(12,2) CHECK (materiais >= 0);
CREATE TABLE IF NOT EXISTS whatsapp_contatos (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    telefone VARCHAR(13) NOT NULL UNIQUE,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    expira_em TIMESTAMPTZ NOT NULL,
    utilizado_em TIMESTAMPTZ,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_usuario ON password_reset_tokens (usuario_id);
COMMIT;
CREATE TABLE IF NOT EXISTS biblioteca_artigos (
    id TEXT PRIMARY KEY,
    titulo TEXT NOT NULL,
    resumo TEXT NOT NULL,
    categoria TEXT NOT NULL,
    nivel TEXT NOT NULL,
    fabricante TEXT NOT NULL,
    atualizado_em DATE NOT NULL,
    status TEXT NOT NULL,
    ordem INTEGER NOT NULL CHECK (ordem > 0),
    tema TEXT NOT NULL,
    secoes JSONB NOT NULL CHECK (jsonb_typeof(secoes) = 'array'),
    fontes JSONB NOT NULL CHECK (jsonb_typeof(fontes) = 'array')
);
CREATE INDEX IF NOT EXISTS biblioteca_artigos_categoria_ordem
    ON biblioteca_artigos (categoria, ordem);
CREATE TABLE IF NOT EXISTS biblioteca_arquivos (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    artigo_id TEXT
        REFERENCES biblioteca_artigos(id)
        ON DELETE SET NULL,

    titulo TEXT NOT NULL,

    tipo VARCHAR(20) NOT NULL
        CHECK (tipo IN ('video', 'pdf', 'imagem')),

    caminho TEXT NOT NULL UNIQUE,

    mime_type VARCHAR(100) NOT NULL,

    tamanho_bytes BIGINT NOT NULL DEFAULT 0
        CHECK (tamanho_bytes >= 0),

    categoria TEXT,

    descricao TEXT,

    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_biblioteca_arquivos_artigo
    ON biblioteca_arquivos(artigo_id);

CREATE INDEX IF NOT EXISTS idx_biblioteca_arquivos_tipo
    ON biblioteca_arquivos(tipo);
CREATE TABLE IF NOT EXISTS conhecimento_trilhas (
    id TEXT PRIMARY KEY,
    titulo TEXT NOT NULL,
    ordem INTEGER NOT NULL UNIQUE CHECK (ordem > 0),
    etapa TEXT NOT NULL,
    descricao TEXT NOT NULL,
    requisito TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS conhecimento_modulos (
    id TEXT PRIMARY KEY,
    trilha_id TEXT NOT NULL REFERENCES conhecimento_trilhas(id),
    titulo TEXT NOT NULL,
    ordem INTEGER NOT NULL CHECK (ordem > 0),
    descricao TEXT NOT NULL,
    UNIQUE (trilha_id, ordem)
);
CREATE TABLE IF NOT EXISTS conhecimento_aulas (
    id TEXT PRIMARY KEY,
    modulo_id TEXT NOT NULL REFERENCES conhecimento_modulos(id),
    titulo TEXT NOT NULL,
    ordem INTEGER NOT NULL CHECK (ordem > 0),
    resumo TEXT NOT NULL,
    nivel TEXT NOT NULL,
    status TEXT NOT NULL,
    atualizado_em DATE NOT NULL,
    secoes JSONB NOT NULL CHECK (jsonb_typeof(secoes) = 'array'),
    fontes JSONB NOT NULL CHECK (jsonb_typeof(fontes) = 'array'),
    UNIQUE (modulo_id, ordem)
);
BEGIN;
CREATE TABLE oficinas (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome VARCHAR(160) NOT NULL,
  cnpj VARCHAR(14) UNIQUE,
  telefone VARCHAR(40),
  endereco VARCHAR(250),
  logo TEXT,
  criada_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  vence_em TIMESTAMPTZ DEFAULT now() + interval '24 hours',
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
BEGIN;
CREATE TABLE politica_apk (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  minima integer NOT NULL DEFAULT 1 CHECK (minima >= 1),
  link text NOT NULL DEFAULT '',
  CHECK (minima = 1 OR link LIKE 'https://%')
);
INSERT INTO politica_apk DEFAULT VALUES;
COMMIT;
BEGIN;
CREATE TABLE assinatura_oficina (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  centavos integer NOT NULL CHECK (centavos BETWEEN 1 AND 99999999)
);
INSERT INTO assinatura_oficina (centavos) VALUES (4990);
COMMIT;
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
