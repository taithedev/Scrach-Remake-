# Scrach Studio

Independent Scratch-inspired editor powered by Blockly, not an official Scratch product. 59 core blocks and 1238 directional unit conversion blocks (1297 total). Conversion pairs are distinct blocks, not 1000 unrelated programming mechanics.

## Start

Requires Node.js 20+. Run `npm install`, copy `.env.example` to `.env`, then `npm start` and visit http://localhost:3000. Local editing and export work without credentials. For cloud accounts, set `DATABASE_URL` to the connection string from Neon project `Scratch Remake` (database `scratch`); do not commit it. The schema has already been created there. For a different database, apply `schema.sql` first. Set `NODE_ENV=production` behind HTTPS. Run `npm test` for catalog checks.

Features: drag-and-drop block editor, search/category filter/sort/pagination, multiple sprites on a canvas stage, event scripts, loops, variables, pen, tones, project JSON export/import, device save and private cloud saves. Passwords use salted scrypt, session tokens are hashed in Postgres, and project queries enforce ownership. Not a complete Scratch 3 clone: no SB3 compatibility, costume painting, broadcast/clone support, public sharing, or per-sprite workspaces yet. Browser and deployed integration tests still required.
