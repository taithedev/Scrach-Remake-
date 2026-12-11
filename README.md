# Scrach Studio V3.1

Independent Scratch-inspired editor. Exactly 5,000 catalog entries: 159 general programming blocks, 2931 preset reporter variants, 1910 directional conversion blocks. Presets and conversions are not 5,000 distinct programming mechanics. The default Core filter hides the extension variants.

## Start
Node.js 20+. Run npm install, copy .env.example to .env, set DATABASE_URL from Neon project Scratch Remake (database scratch), then npm start. Homepage at http://localhost:3000; editor at /editor. Existing Neon database has received migrations through 003. Never commit credentials. Use HTTPS and NODE_ENV=production on hosting. Run npm test for catalog checks.

## Owner setup
Register first. Verify the intended account UUID privately in the Neon accounts table; then run npm run grant-owner -- <verified UUID> in a trusted local server environment with DATABASE_URL. No automatic username-based promotion or public owner claim. Owner gets an owner-only control center, global aggregate statistics, site announcement editing, 500 projects and 200 studios. Normal limits: 100 projects and 50 studios. Role and limits are checked server-side.

## Features
Separate landing page, redesigned navigation, six themes, recent projects, private studios, searchable core and extension blocks, lists/sensors/geometry/colors/logic, broadcast, templates, local autosave, cloud storage and JSON export/import. No public profiles, collaboration or Scratch SB3 compatibility; browser and deployed integration tests remain required.

V3.1 replaces the promotional homepage with a compact project dashboard, direct template and studio links, a vertical block category rail, and consistent flat controls across the six themes. Light is the default for new local sessions. Existing saved preferences remain unchanged.
