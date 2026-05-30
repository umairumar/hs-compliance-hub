-- Run alone first if combining migrations fails (enum commit rule)
alter type user_role add value if not exists 'platform_admin';
