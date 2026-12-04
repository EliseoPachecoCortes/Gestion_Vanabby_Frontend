-- Las tablas del dump no traen autoincremento: los id son integer sin default.
-- Este script crea una secuencia por cada llave primaria de una sola columna entera
-- y la deja en el siguiente valor libre. Se puede ejecutar varias veces sin problema.
DO $$
DECLARE
  r record;
  seq text;
BEGIN
  FOR r IN
    SELECT n.nspname AS esquema, c.relname AS tabla, a.attname AS columna
    FROM pg_index i
    JOIN pg_class c ON c.oid = i.indrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum = i.indkey[0]
    WHERE i.indisprimary AND i.indnatts = 1 AND n.nspname = 'vanabby'
      AND a.atttypid = 'int4'::regtype
      AND NOT EXISTS (SELECT 1 FROM pg_attrdef d WHERE d.adrelid = c.oid AND d.adnum = a.attnum)
  LOOP
    seq := format('%I.%I', r.esquema, r.tabla || '_' || r.columna || '_seq');
    EXECUTE format('CREATE SEQUENCE IF NOT EXISTS %s OWNED BY %I.%I.%I', seq, r.esquema, r.tabla, r.columna);
    EXECUTE format('SELECT setval(%L, COALESCE((SELECT MAX(%I) FROM %I.%I), 0) + 1, false)', seq, r.columna, r.esquema, r.tabla);
    EXECUTE format('ALTER TABLE %I.%I ALTER COLUMN %I SET DEFAULT nextval(%L)', r.esquema, r.tabla, r.columna, seq);
  END LOOP;
END $$;
