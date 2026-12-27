-- V13: Add human-readable product_id (e.g. pod-26-12-2026-01) and atomic sequence table

ALTER TABLE product ADD COLUMN IF NOT EXISTS product_id VARCHAR(40);

CREATE TABLE IF NOT EXISTS product_id_sequence (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL,
    seq_date DATE NOT NULL,
    last_seq INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT uk_product_id_seq_company_date UNIQUE (company_id, seq_date)
);

-- Deterministically backfill existing products using created_at date and daily sequence
WITH ranked AS (
    SELECT
        id,
        company_id,
        DATE(COALESCE(created_at, NOW())) AS seq_date,
        ROW_NUMBER() OVER (
            PARTITION BY company_id, DATE(COALESCE(created_at, NOW()))
            ORDER BY COALESCE(created_at, NOW()) ASC, id ASC
        ) AS seq_num
    FROM product
    WHERE product_id IS NULL
)
UPDATE product p
SET product_id = 'pod-' || TO_CHAR(r.seq_date, 'DD-MM-YYYY') || '-' || LPAD(r.seq_num::text, 2, '0')
FROM ranked r
WHERE p.id = r.id;

-- Seed sequence table so new products continue from the highest existing sequence per (company_id, seq_date)
INSERT INTO product_id_sequence (id, company_id, seq_date, last_seq)
SELECT
    gen_random_uuid(),
    company_id,
    DATE(COALESCE(created_at, NOW())) AS seq_date,
    COUNT(*)::integer AS last_seq
FROM product
WHERE company_id IS NOT NULL
GROUP BY company_id, DATE(COALESCE(created_at, NOW()))
ON CONFLICT (company_id, seq_date)
DO UPDATE SET last_seq = GREATEST(product_id_sequence.last_seq, EXCLUDED.last_seq);

ALTER TABLE product ALTER COLUMN product_id SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uk_product_company_product_id ON product(company_id, product_id);
CREATE INDEX IF NOT EXISTS idx_product_product_id ON product(product_id);
