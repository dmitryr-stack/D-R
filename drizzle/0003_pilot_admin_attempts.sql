-- Shared, durable per-identity PIN attempt budget across all five projects.
CREATE TABLE IF NOT EXISTS pilot_admin_login_attempt (
 actor TEXT PRIMARY KEY NOT NULL,
 attempts INTEGER NOT NULL CHECK(attempts BETWEEN 1 AND 5),
 expires INTEGER NOT NULL
);
