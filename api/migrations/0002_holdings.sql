-- positions typed in by hand; broker holdings are never stored
CREATE TABLE holdings (
  user_id     TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  ticker      TEXT NOT NULL,
  units       REAL NOT NULL,
  cost        REAL,               -- average cost per unit in USD, optional
  added_at    INTEGER NOT NULL,
  PRIMARY KEY (user_id, ticker)
);
