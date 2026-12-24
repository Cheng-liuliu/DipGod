CREATE TABLE users (
  id          TEXT PRIMARY KEY,
  google_sub  TEXT NOT NULL UNIQUE,
  email       TEXT NOT NULL,
  lang        TEXT NOT NULL DEFAULT 'en',
  alerts      INTEGER NOT NULL DEFAULT 0,
  last_alert  TEXT,               -- as_of of the last signal file handled for this user
  broker_key  TEXT,               -- SnapTrade user secret, AES-GCM encrypted
  created_at  INTEGER NOT NULL
);
CREATE INDEX users_alerts ON users (alerts, last_alert);

CREATE TABLE sessions (
  token_hash  TEXT PRIMARY KEY,   -- SHA-256 of the cookie, never the cookie itself
  user_id     TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at  INTEGER NOT NULL
);
CREATE INDEX sessions_user ON sessions (user_id);
CREATE INDEX sessions_expiry ON sessions (expires_at);

CREATE TABLE watchlist (
  user_id     TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  ticker      TEXT NOT NULL,
  added_at    INTEGER NOT NULL,
  PRIMARY KEY (user_id, ticker)
);
