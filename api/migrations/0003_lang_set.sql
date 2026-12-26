-- 1 once the person has picked a language; until then `lang` is only the default
ALTER TABLE users ADD COLUMN lang_set INTEGER NOT NULL DEFAULT 0;
UPDATE users SET lang_set = 1 WHERE alerts = 1 OR lang <> 'en';
