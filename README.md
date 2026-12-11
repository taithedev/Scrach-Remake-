# Scrach Studio V2

Independent Scratch-inspired Blockly editor. 118 core blocks, 1910 directional conversion blocks, 2028 total. The count includes conversion pairs, not 2028 unrelated programming mechanics.

## Features
Six themes, category rail, search, sort, block favorites, undo/redo, stage fullscreen, autosave, project dashboard, private studios, descriptions, project favorites and duplication, four starter templates, sensors, lists, broadcasts, advanced math/text, Neon-backed accounts and private storage.

## Start
Node.js 20+. Run `npm install`, copy `.env.example` to `.env`, set `DATABASE_URL` using Neon project Scratch Remake (database scratch), then `npm start`. Open http://localhost:3000. Never commit the database URL. Use HTTPS and NODE_ENV=production in production. Existing Neon database already received migrations/002_studios.sql. New databases use schema.sql. Local editing works without database credentials. Run `npm test` for catalog checks.

## Limitations
Not full Scratch compatibility: SB3 import, costume drawing, per-sprite scripts, public sharing and collaboration are not implemented. Syntax and catalog validation performed; browser and deployed integration testing still required.
