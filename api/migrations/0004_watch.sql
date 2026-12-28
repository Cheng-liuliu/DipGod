-- the site's own health, one row per kind of problem; mailed to the owner, see src/watch.js
CREATE TABLE watch (
  key         TEXT PRIMARY KEY,   -- update, site, stocks, macro
  state       TEXT NOT NULL DEFAULT '',   -- what is wrong now, '' when fine
  told        TEXT NOT NULL DEFAULT '',   -- the state the last mail was about
  note        TEXT NOT NULL DEFAULT '',   -- details for the mail
  changed_at  INTEGER NOT NULL
);
