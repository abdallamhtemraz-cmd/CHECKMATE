# CHECKMATE ♟

A bilingual (English / Arabic) dark-luxury chess platform.

## Phase 1 — UI foundation
- Responsive landing page with dark charcoal and gold visual identity.
- English / Arabic language toggle with RTL layout and saved preference.
- Play mode selection, account entry screen, leaderboard shell, and game screen.

## Phase 2 — Browser chess gameplay
- Legal chess moves and standard game-end rules powered by chess.js.
- Local two-player mode on the same device.
- Computer opponent with three selectable search depths.
- Configurable clocks: Bullet, Blitz, Rapid, and Classical, with increment options.
- Move list, undo, board flip, check/checkmate/draw handling, and timeout/resignation results.
- Responsive board layout for desktop and mobile.
- Three piece presentations, animated move arrivals, check highlighting, and synthesized move/capture/check sounds.
- Global night/sunny themes with an animated wipe transition, sound toggle, and reduced-motion support.
- Scroll reveal and micro-interaction motion across the site.

## Project structure
```
CHECKMATE/
├── index.html
├── play.html
├── game.html
├── login.html
├── leaderboard.html
├── assets/
│   ├── css/
│   │   ├── styles.css
│   │   ├── pages.css
│   │   └── chess.css
│   ├── js/
│   │   ├── app.js
│   │   └── chess-game.js
│   └── images/
│       └── favicon.svg
└── README.md
```

## Run
Open `index.html` in a modern browser. The chess rules library is loaded from a CDN, so an internet connection is required.

## Roadmap
1. UI foundation — complete
2. Local and computer gameplay — implemented
3. Supabase authentication, profiles, avatars, and database
4. Online matchmaking, private rooms, realtime moves, and reconnect handling
5. ELO ratings, history, leaderboard, tournaments, and analysis
6. Testing, security, accessibility, and Vercel deployment

## Current limitations
- Online multiplayer is not active yet.
- Sign-up/sign-in code and the profile schema are prepared, but authentication remains inactive until the CHECKMATE Supabase URL and public key are configured and the SQL schema is run.
- The computer opponent is a lightweight browser-based search engine, not Stockfish.

## Site polish and chess preferences\n- Classic, Royal glass, and Minimal letters piece styles.\n- Animated piece movement, synthesized chess sound effects, and persistent sound preference.\n- Sunny/night theme switch with a radial animated transition; preference persists between pages.\n- Scroll reveals, responsive controls, and reduced-motion accessibility.\n\n## Phase 3 — Supabase account foundation
- Added profile schema with unique usernames, default 1200 rating, public profile reads, and owner-only profile writes.
- Added avatar storage bucket and user-folder upload policies.
- Added sign-up / sign-in client flow and optional avatar upload.
- Before authentication can run, configure `assets/js/supabase-config.js` with the CHECKMATE Supabase Project URL and public anon/publishable key, then run `supabase/schema.sql` in the Supabase SQL Editor.
- Never use a service-role or secret key in browser code.
