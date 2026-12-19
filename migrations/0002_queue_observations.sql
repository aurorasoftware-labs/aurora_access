CREATE TABLE IF NOT EXISTS queue_observations (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL CHECK(status IN ('queued','processing','complete','failed','cancelled')),
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL,
  expiresAt INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS queue_observations_expiry ON queue_observations(expiresAt);
