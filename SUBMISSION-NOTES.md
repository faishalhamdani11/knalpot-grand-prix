# Submission notes — Knalpot Grand Prix

Prepared locally by Bro for Faishal on 3 Dec 2026 (Asia/Jakarta) for the make.fun bounty “Make the best racing game”.

## Entry summary

- Title: Knalpot Grand Prix
- Format: original top-down browser racing game, static files only, no network requests.
- Race format: 3 laps, 5 cars, lap counter, speed readout in km/h, race position, minimap, off-track slowdown, finish screen.
- Controls: WASD/arrow keys, Space brake, R restart, P pause, M sound toggle; touch buttons on coarse pointers.
- Visuals: canvas-drawn circuit, start/finish checker line and gantry, rival cars, exhaust flame on the player car.

## Files prepared

- `game/index.html`, `game/style.css`, `game/game.js`
- `main.ts` packaging script for Node 22+
- `screenshots/menu.png`, `screenshots/race.png`, `screenshots/finish.png`
- `README.md`, `LICENSE`, `SUBMIT-CHECKLIST.txt`

## Build/test notes

- `node --check game/game.js` passed.
- `node main.ts` passed and wrote `out/dossier.json` plus `out/game/`.
- Screenshots were rendered from the game's own code in headless Chromium.

## Not done by Bro

Bro did not create a GitHub account/repository, download or run the bounty kit/CLI, create or use a Solana wallet/keypair, sign anything, submit the entry, or claim rewards. Those account-side steps remain with Faishal.
