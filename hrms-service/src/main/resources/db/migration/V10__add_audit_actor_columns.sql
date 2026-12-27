-- Add created_by, created_by_username, updated_by, updated_by_username to all HRMS tables that have created_at
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (
        SELECT c.table_name
        FROM information_schema.columns c
        JOIN information_schema.tables t ON c.table_name = t.table_name AND c.table_schema = t.table_schema
        WHERE c.table_schema = 'public'
          AND c.column_name = 'created_at'
          AND t.table_type = 'BASE TABLE'
    )
    LOOP
        EXECUTE 'ALTER TABLE ' || quote_ident(r.table_name) || ' ADD COLUMN IF NOT EXISTS created_by UUID';
        EXECUTE 'ALTER TABLE ' || quote_ident(r.table_name) || ' ADD COLUMN IF NOT EXISTS created_by_username VARCHAR(255)';
        EXECUTE 'ALTER TABLE ' || quote_ident(r.table_name) || ' ADD COLUMN IF NOT EXISTS updated_by UUID';
        EXECUTE 'ALTER TABLE ' || quote_ident(r.table_name) || ' ADD COLUMN IF NOT EXISTS updated_by_username VARCHAR(255)';
    END LOOP;
END $$;
