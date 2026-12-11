ALTER TABLE accounts ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'member' CHECK (role IN ('member','owner'));
CREATE TABLE IF NOT EXISTS studio_config (key text PRIMARY KEY, value text NOT NULL CHECK (length(value)<=500));
INSERT INTO studio_config(key,value) VALUES ('announcement','') ON CONFLICT DO NOTHING;
