-- Optional seed: example centres (add your 105+ via admin UI or bulk import)
-- Run after migration. Replace region_id with actual UUIDs from your regions table.

-- Example (uncomment and adjust after first migration):
-- insert into centres (region_id, name, code, city, postcode) values
--   ((select id from regions where code = 'LSE'), 'Example Centre A', 'LSE-001', 'London', 'SW1A 1AA');
