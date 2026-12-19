CREATE TABLE IF NOT EXISTS demo_quotas (
  id TEXT PRIMARY KEY,
  remaining INTEGER NOT NULL DEFAULT 10 CHECK (remaining BETWEEN 0 AND 100000),
  used INTEGER NOT NULL DEFAULT 0 CHECK (used >= 0),
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS demo_quotas_updated ON demo_quotas(updatedAt DESC);
CREATE TABLE IF NOT EXISTS demo_quota_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quotaId TEXT NOT NULL REFERENCES demo_quotas(id),
  actor TEXT NOT NULL,
  remaining INTEGER NOT NULL,
  at TEXT NOT NULL
);
