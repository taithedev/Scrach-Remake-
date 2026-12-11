CREATE TABLE IF NOT EXISTS accounts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), username text NOT NULL, password_hash text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), CHECK (username ~ '^[A-Za-z0-9_]{3,24}$'));
CREATE UNIQUE INDEX IF NOT EXISTS accounts_username_ci ON accounts(lower(username));
CREATE TABLE IF NOT EXISTS sessions (token_hash text PRIMARY KEY, account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, expires_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS projects (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, title text NOT NULL CHECK (length(title) BETWEEN 1 AND 100), data jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS projects_owner_updated ON projects(account_id, updated_at DESC);
CREATE TABLE IF NOT EXISTS auth_limits (key text PRIMARY KEY, attempts integer NOT NULL, window_start timestamptz NOT NULL);
