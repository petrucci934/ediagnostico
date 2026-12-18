BEGIN;
CREATE TABLE assinatura_oficina (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  centavos integer NOT NULL CHECK (centavos BETWEEN 1 AND 99999999)
);
INSERT INTO assinatura_oficina (centavos) VALUES (4990);
COMMIT;
