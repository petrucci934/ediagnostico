-- Para bases que já possuem oficinas. Preserva todos os vencimentos existentes.
ALTER TABLE oficinas ALTER COLUMN vence_em SET DEFAULT now() + interval '120 hours';
