CREATE TABLE IF NOT EXISTS pilot_project_history (
  project TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK (revision >= 0),
  data TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (project, revision)
);
--> statement-breakpoint
INSERT OR IGNORE INTO pilot_project_history(project,revision,data,updated_at)
SELECT project,revision,data,updated_at FROM pilot_project_config;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS pilot_project_history_insert
AFTER INSERT ON pilot_project_config
BEGIN
 INSERT OR IGNORE INTO pilot_project_history(project,revision,data,updated_at)
 VALUES (NEW.project,0,NULL,NEW.updated_at), (NEW.project,NEW.revision,NEW.data,NEW.updated_at);
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS pilot_project_history_update
AFTER UPDATE ON pilot_project_config
BEGIN
 INSERT OR IGNORE INTO pilot_project_history(project,revision,data,updated_at)
 VALUES (NEW.project,NEW.revision,NEW.data,NEW.updated_at);
 DELETE FROM pilot_project_history WHERE project=NEW.project AND revision<NEW.revision-29;
END;
