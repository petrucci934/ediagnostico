BEGIN;
CREATE TABLE politica_apk (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  minima integer NOT NULL DEFAULT 1 CHECK (minima >= 1),
  link text NOT NULL DEFAULT '',
  CHECK (minima = 1 OR link LIKE 'https://%')
);
INSERT INTO politica_apk DEFAULT VALUES;
COMMIT;
