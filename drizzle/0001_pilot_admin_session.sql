CREATE TABLE pilot_admin_session (
  token_hash TEXT PRIMARY KEY NOT NULL,
  actor TEXT NOT NULL,
  expires INTEGER NOT NULL
);
