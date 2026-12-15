-- 64kb.msaraiva.org ranking & play counter schema (Cloudflare D1 / SQLite)

CREATE TABLE IF NOT EXISTS demo_stats (
  demo_id TEXT PRIMARY KEY,
  votes INTEGER NOT NULL DEFAULT 0,
  plays INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- Deduplicated votes: 1 vote per (demo_id, voter_hash)
-- voter_hash = SHA-256(VOTE_SALT + ":" + ip + ":" + demo_id) — never stores raw IPs
CREATE TABLE IF NOT EXISTS demo_votes (
  demo_id TEXT NOT NULL,
  voter_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (demo_id, voter_hash)
);

CREATE INDEX IF NOT EXISTS idx_demo_stats_ranking
  ON demo_stats (votes DESC, plays DESC);

CREATE INDEX IF NOT EXISTS idx_demo_votes_voter
  ON demo_votes (voter_hash);
