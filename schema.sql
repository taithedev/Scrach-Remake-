CREATE TABLE IF NOT EXISTS accounts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), username text NOT NULL, password_hash text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), CHECK (username ~ '^[A-Za-z0-9_]{3,24}$'));
CREATE UNIQUE INDEX IF NOT EXISTS accounts_username_ci ON accounts(lower(username));
CREATE TABLE IF NOT EXISTS sessions (token_hash text PRIMARY KEY, account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, expires_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS projects (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, title text NOT NULL CHECK (length(title) BETWEEN 1 AND 100), data jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS projects_owner_updated ON projects(account_id, updated_at DESC);
CREATE TABLE IF NOT EXISTS auth_limits (key text PRIMARY KEY, attempts integer NOT NULL, window_start timestamptz NOT NULL);

ALTER TABLE accounts ADD COLUMN IF NOT EXISTS theme text NOT NULL DEFAULT 'midnight' CHECK (theme IN ('midnight','light','oled','ocean','violet','forest'));
ALTER TABLE projects ADD COLUMN IF NOT EXISTS favorite boolean NOT NULL DEFAULT false;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '' CHECK (length(description)<=500);
CREATE TABLE IF NOT EXISTS studios (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, title text NOT NULL CHECK (length(title) BETWEEN 1 AND 80), description text NOT NULL DEFAULT '' CHECK (length(description)<=500), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(id,account_id));
CREATE UNIQUE INDEX IF NOT EXISTS projects_id_owner ON projects(id,account_id);
CREATE TABLE IF NOT EXISTS studio_projects (studio_id uuid NOT NULL, project_id uuid NOT NULL, account_id uuid NOT NULL, added_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(studio_id,project_id), FOREIGN KEY(studio_id,account_id) REFERENCES studios(id,account_id) ON DELETE CASCADE, FOREIGN KEY(project_id,account_id) REFERENCES projects(id,account_id) ON DELETE CASCADE);
CREATE INDEX IF NOT EXISTS studios_owner ON studios(account_id,created_at DESC);

ALTER TABLE accounts ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'member' CHECK (role IN ('member','owner'));
CREATE TABLE IF NOT EXISTS studio_config (key text PRIMARY KEY, value text NOT NULL CHECK (length(value)<=500));
INSERT INTO studio_config(key,value) VALUES ('announcement','') ON CONFLICT DO NOTHING;
