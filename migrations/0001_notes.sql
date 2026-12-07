-- Notes, one row per note, owned by a Clerk user.
-- body, colors and position hold JSON strings exactly as the UI sends them.
CREATE TABLE notes (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL,
  body       TEXT NOT NULL DEFAULT '""',
  colors     TEXT NOT NULL,
  position   TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX notes_user_id ON notes (user_id, created_at);
