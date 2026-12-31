CREATE TABLE pilot_project_config (
  project TEXT PRIMARY KEY NOT NULL,
  revision INTEGER NOT NULL CHECK (revision > 0),
  data TEXT,
  updated_at TEXT NOT NULL
);
