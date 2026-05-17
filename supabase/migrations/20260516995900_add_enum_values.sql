-- Run this FIRST (separate transaction). PostgreSQL requires new enum values
-- to be committed before they can be used in constraints, policies, etc.

alter type check_frequency add value if not exists 'monthly';
alter type user_role add value if not exists 'trustee';
