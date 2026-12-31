-- Legacy sessions remain unbound and cannot satisfy the new credential epoch check.
CREATE TABLE pilot_admin_credential_epoch (
 id INTEGER PRIMARY KEY CHECK(id=1),
 fingerprint TEXT NOT NULL CHECK(length(fingerprint)=64),
 generation TEXT NOT NULL CHECK(length(generation)=64)
);
--> statement-breakpoint
ALTER TABLE pilot_admin_session ADD COLUMN credential_epoch TEXT CHECK(credential_epoch IS NULL OR length(credential_epoch)=64);
