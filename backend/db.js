import Database from 'better-sqlite3';

const db = new Database('./boto.db');

db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS demos (
  id TEXT PRIMARY KEY,
  title TEXT,
  brand_color TEXT,
  logo_url TEXT,
  share_slug TEXT UNIQUE,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS steps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  demo_id TEXT NOT NULL,
  step_index INTEGER NOT NULL,
  image_url TEXT NOT NULL,
  annotations_json TEXT NOT NULL DEFAULT '[]',
  FOREIGN KEY (demo_id) REFERENCES demos(id)
);
`);

export default db;