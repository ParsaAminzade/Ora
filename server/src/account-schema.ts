// The account tables. Kept in a file with no imports, so db.ts can use it without an import cycle.
export const ACCOUNT_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS members (
    email TEXT PRIMARY KEY, salt TEXT NOT NULL, hash TEXT NOT NULL, created INTEGER NOT NULL, verified INTEGER NOT NULL DEFAULT 0,
    rev INTEGER NOT NULL DEFAULT 0, box TEXT, box_at INTEGER, size INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS member_sessions (token TEXT PRIMARY KEY, email TEXT NOT NULL, created INTEGER NOT NULL, seen INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS member_sessions_email ON member_sessions(email)`,
  `CREATE TABLE IF NOT EXISTS member_fails (email TEXT NOT NULL, at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS member_codes (email TEXT NOT NULL, purpose TEXT NOT NULL, code TEXT NOT NULL, expires INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (email, purpose))`,
  `CREATE TABLE IF NOT EXISTS member_mails (email TEXT NOT NULL, at INTEGER NOT NULL)`,
];
