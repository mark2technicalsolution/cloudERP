-- V15: Add atomic sequence table for Opening Stock document numbers (OS-YYYY-NNN)

CREATE TABLE IF NOT EXISTS opening_stock_sequence (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL,
    doc_year INTEGER NOT NULL,
    last_seq INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT uk_opening_stock_seq_company_year UNIQUE (company_id, doc_year)
);

-- Seed sequence table from existing OS-YYYY-NNN rows per (company_id, year)
INSERT INTO opening_stock_sequence (id, company_id, doc_year, last_seq)
SELECT
    gen_random_uuid(),
    company_id,
    EXTRACT(YEAR FROM COALESCE(opening_date, created_at, NOW()))::integer AS doc_year,
    MAX(
        CASE
            WHEN opening_stock_no ~ '^OS-[0-9]{4}-[0-9]+$'
            THEN SPLIT_PART(opening_stock_no, '-', 3)::integer
            ELSE 0
        END
    ) AS last_seq
FROM opening_stock
WHERE company_id IS NOT NULL
GROUP BY company_id, EXTRACT(YEAR FROM COALESCE(opening_date, created_at, NOW()))::integer
ON CONFLICT (company_id, doc_year)
DO UPDATE SET last_seq = GREATEST(opening_stock_sequence.last_seq, EXCLUDED.last_seq);

CREATE UNIQUE INDEX IF NOT EXISTS uk_opening_stock_company_no ON opening_stock(company_id, opening_stock_no);
