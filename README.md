# CHECKMATE ♟

A bilingual (English / Arabic) dark-luxury chess platform.

## Phase 1 — UI foundation
- Responsive landing page with dark charcoal and gold visual identity.
- English / Arabic language toggle with RTL layout and saved preference.
- Play mode selection, account entry screen, leaderboard shell, and game screen placeholder.
- Shared CSS design system and page-specific styles.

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
│   │   └── pages.css
│   ├── js/
│   │   └── app.js
│   └── images/
│       └── favicon.svg
└── README.md
```

## Run locally
Open `index.html` in a browser or serve the repository with any static web server.

## Roadmap
1. UI foundation (current)
2. Legal chess gameplay, clocks, local play, and Stockfish computer opponent
3. Supabase authentication, profiles, avatars, and database
4. Online matchmaking, private rooms, realtime moves, and reconnect handling
5. ELO ratings, history, leaderboard, tournaments, and analysis
6. Testing, security, accessibility, and Vercel deployment

> Online play and account forms are visual placeholders until their backend is implemented.