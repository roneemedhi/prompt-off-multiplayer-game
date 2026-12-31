# Changelog

## [0.1.0] - 2026-12-31
- Real light and dark themes with external pre-paint theme.js, AA text opacity fixes, system fonts (Google Fonts CDN removed).
- public/_headers CSP, script-src 'self' plus auth host, no unsafe-inline. Supabase connect-src kept for multiplayer.
- Removed the hardcoded room-code trigger that opened the test panel. The panel file is left in place, unreachable, pending Ronee's deletion decision.
- Missing Supabase configuration no longer blanks the page, clear setup notice instead.
- Slider values use a clampNumber helper (0 to 100 in the game, numeric cap 1,000,000 in code). No 3D, a flat party game does not need it.


All notable changes to Prompt Off Multiplayer Game are documented here.

## [Unreleased]
- Repository standardisation: documentation, community files, CI and smoke tests.
