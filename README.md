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
- Sign-up and sign-in are UI placeholders until Supabase is connected.
- The computer opponent is a lightweight browser-based search engine, not Stockfish.
