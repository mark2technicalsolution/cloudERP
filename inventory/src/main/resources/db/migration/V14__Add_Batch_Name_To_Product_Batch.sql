-- V14: Add batch_name to product_batch
ALTER TABLE product_batch ADD COLUMN IF NOT EXISTS batch_name VARCHAR(255);
CREATE INDEX IF NOT EXISTS idx_product_batch_name ON product_batch(batch_name);
