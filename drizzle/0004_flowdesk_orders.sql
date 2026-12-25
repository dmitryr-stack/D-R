CREATE TABLE flowdesk_order (
 owner_actor TEXT NOT NULL CHECK(length(owner_actor)=67),
 id TEXT NOT NULL CHECK(length(id)=36),
 title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 100),
 client TEXT NOT NULL CHECK(length(client) BETWEEN 1 AND 100),
 amount_cents INTEGER NOT NULL CHECK(typeof(amount_cents)='integer' AND amount_cents BETWEEN 0 AND 100000000),
 status TEXT NOT NULL CHECK(status IN ('new','active','done','cancelled')),
 revision INTEGER NOT NULL CHECK(typeof(revision)='integer' AND revision BETWEEN 1 AND 999999999),
 updated_at TEXT NOT NULL,
 PRIMARY KEY(owner_actor,id)
);
