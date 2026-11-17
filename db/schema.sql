-- Raveview: esquema de la base de datos (reconstruido a partir de las consultas que hacía la app a Supabase).
-- Se aplica automáticamente la primera vez que arranca el contenedor de Postgres (volumen vacío).
-- Las BD ya existentes se actualizan con db/migrations/*.sql (este fichero ya las incluye).

CREATE EXTENSION IF NOT EXISTS citext;

-- ───── Auth (sustituye a auth.users / sesiones de Supabase) ─────
CREATE TABLE users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         citext NOT NULL UNIQUE,
  password_hash text,                     -- NULL en cuentas solo-Google
  email_verified boolean NOT NULL DEFAULT false,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- Se guarda el SHA-256 del token, nunca el token de la cookie.
CREATE TABLE sessions (
  id         text PRIMARY KEY,
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  user_agent text,
  last_seen_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sessions_user_idx ON sessions(user_id);

CREATE TABLE oauth_accounts (
  provider         text NOT NULL,
  provider_user_id text NOT NULL,
  user_id          uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email            text,
  created_at       timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (provider, provider_user_id),
  UNIQUE (provider, user_id)
);

CREATE TABLE passkeys (
  id           text PRIMARY KEY,                 -- credential ID (base64url)
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  public_key   bytea NOT NULL,
  counter      bigint NOT NULL DEFAULT 0,
  transports   text[] NOT NULL DEFAULT '{}',
  name         text NOT NULL DEFAULT 'Passkey',
  created_at   timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz
);
CREATE INDEX passkeys_user_idx ON passkeys(user_id);

-- ───── Perfiles ─────
CREATE TABLE profiles (
  id              uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  username        citext NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9_.]{3,30}$'),
  display_name    text,
  avatar_url      text,
  is_admin        boolean NOT NULL DEFAULT false,
  followers_count integer NOT NULL DEFAULT 0,
  following_count integer NOT NULL DEFAULT 0,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- ───── Sets ─────
CREATE TABLE dj_sets (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title         text NOT NULL,
  artist_name   text NOT NULL DEFAULT '',
  url           text NOT NULL UNIQUE,
  platform      text NOT NULL CHECK (platform IN ('youtube', 'soundcloud')),
  duration_sec  integer,
  uploaded_at   date,
  thumbnail_url text,
  created_by    uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- ───── Reseñas (una por usuario y set) ─────
CREATE TABLE reviews (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  set_id      uuid NOT NULL REFERENCES dj_sets(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  rating      smallint NOT NULL CHECK (rating BETWEEN 1 AND 10),
  comment     text NOT NULL DEFAULT '',
  was_present boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (set_id, user_id)
);
CREATE INDEX reviews_user_idx ON reviews(user_id, created_at DESC);
CREATE INDEX reviews_set_idx  ON reviews(set_id, created_at DESC);

-- ───── Seguidores ─────
CREATE TABLE follows (
  follower_id  uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  following_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, following_id),
  CHECK (follower_id <> following_id)
);
CREATE INDEX follows_following_idx ON follows(following_id);

-- Mantiene followers_count / following_count
CREATE FUNCTION follows_counts() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE profiles SET following_count = following_count + 1 WHERE id = NEW.follower_id;
    UPDATE profiles SET followers_count = followers_count + 1 WHERE id = NEW.following_id;
  ELSE
    UPDATE profiles SET following_count = greatest(following_count - 1, 0) WHERE id = OLD.follower_id;
    UPDATE profiles SET followers_count = greatest(followers_count - 1, 0) WHERE id = OLD.following_id;
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER follows_counts_trg AFTER INSERT OR DELETE ON follows
  FOR EACH ROW EXECUTE FUNCTION follows_counts();

-- ───── Vista pública con nota media y nº de reseñas ─────
CREATE VIEW dj_sets_public AS
SELECT
  s.id,
  s.title,
  s.artist_name                                   AS artist,
  s.url,
  s.platform,
  s.duration_sec                                  AS "durationSec",
  to_char(s.uploaded_at, 'YYYY-MM-DD')            AS "uploadedAt",
  s.thumbnail_url                                 AS "thumbnailUrl",
  coalesce(round(avg(r.rating), 1), 0)::float8    AS rating,
  count(r.id)::int                                AS "reviewCount",
  s.created_at
FROM dj_sets s
LEFT JOIN reviews r ON r.set_id = s.id
GROUP BY s.id;
