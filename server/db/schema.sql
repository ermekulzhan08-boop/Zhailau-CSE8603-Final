CREATE TABLE IF NOT EXISTS users (
 id UUID PRIMARY KEY, name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 40),
 email TEXT NOT NULL UNIQUE CHECK (email = lower(email)), password_hash TEXT NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (
 token_hash TEXT PRIMARY KEY, user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expires_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE IF NOT EXISTS posts (
 id UUID PRIMARY KEY, user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 place_id TEXT NOT NULL DEFAULT '', place_name TEXT NOT NULL DEFAULT '',
 text TEXT NOT NULL CHECK (char_length(text) <= 1000), photo TEXT, hidden BOOLEAN NOT NULL DEFAULT false,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(), CHECK (text <> '' OR photo IS NOT NULL)
);
CREATE TABLE IF NOT EXISTS comments (
 id UUID PRIMARY KEY, post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
 user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE, text TEXT NOT NULL CHECK (char_length(text) BETWEEN 1 AND 500),
 hidden BOOLEAN NOT NULL DEFAULT false, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS likes (
 post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE, user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 PRIMARY KEY(post_id,user_id)
);
CREATE TABLE IF NOT EXISTS reports (
 id UUID PRIMARY KEY, post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
 comment_id UUID REFERENCES comments(id) ON DELETE CASCADE, user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS saved_items (
 user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK (kind IN ('favorites','plans')), item_id TEXT NOT NULL CHECK(char_length(item_id) BETWEEN 1 AND 160),
 data JSONB NOT NULL CHECK(jsonb_typeof(data) = 'object'), created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,kind,item_id)
);
CREATE INDEX IF NOT EXISTS posts_place_idx ON posts(place_id,created_at DESC);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);
