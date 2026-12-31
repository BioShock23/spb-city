CREATE TABLE race_rooms (code TEXT PRIMARY KEY NOT NULL, revision INTEGER NOT NULL, touched INTEGER NOT NULL, payload TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX race_rooms_touched ON race_rooms(touched);
