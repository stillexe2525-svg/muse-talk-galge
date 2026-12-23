CREATE TABLE turns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_text TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  dispatched INTEGER NOT NULL DEFAULT 0,
  segments TEXT,
  replied_at INTEGER,
  error TEXT
);
--> statement-breakpoint
CREATE TABLE memories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  text TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
