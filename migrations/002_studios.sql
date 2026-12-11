ALTER TABLE accounts ADD COLUMN IF NOT EXISTS theme text NOT NULL DEFAULT 'midnight' CHECK (theme IN ('midnight','light','oled','ocean','violet','forest'));
ALTER TABLE projects ADD COLUMN IF NOT EXISTS favorite boolean NOT NULL DEFAULT false;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '' CHECK (length(description)<=500);
CREATE TABLE IF NOT EXISTS studios (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, title text NOT NULL CHECK (length(title) BETWEEN 1 AND 80), description text NOT NULL DEFAULT '' CHECK (length(description)<=500), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(id,account_id));
CREATE UNIQUE INDEX IF NOT EXISTS projects_id_owner ON projects(id,account_id);
CREATE TABLE IF NOT EXISTS studio_projects (studio_id uuid NOT NULL, project_id uuid NOT NULL, account_id uuid NOT NULL, added_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(studio_id,project_id), FOREIGN KEY(studio_id,account_id) REFERENCES studios(id,account_id) ON DELETE CASCADE, FOREIGN KEY(project_id,account_id) REFERENCES projects(id,account_id) ON DELETE CASCADE);
CREATE INDEX IF NOT EXISTS studios_owner ON studios(account_id,created_at DESC);
