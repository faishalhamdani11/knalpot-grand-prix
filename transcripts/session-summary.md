# Session summary — Knalpot Grand Prix

This is a human-readable summary of the AI coding-agent session that built the entry. If the bounty submission form requires raw transcripts, attach the exported session transcript alongside this summary.

## What was built

- Original offline browser racing game: **Knalpot Grand Prix**.
- Static files only: `game/index.html`, `game/style.css`, `game/game.js`.
- Gameplay: 3 laps, 5 cars, lap counter, speed readout in km/h, race position, minimap, off-track slowdown, finish screen.
- Controls: WASD/arrow keys, Space brake, R restart, P pause, M sound toggle; touch buttons on coarse pointers.
- Packaging: `main.ts` copies `game/` into `out/game/` and writes `out/dossier.json`.
- Screenshots: `screenshots/menu.png`, `screenshots/race.png`, `screenshots/finish.png` rendered from the game's own code in headless Chromium.

## Verification done

- `node --check game/game.js` passed.
- `node main.ts` passed and wrote `out/dossier.json` plus `out/game/`.
- Public repo prepared at https://github.com/faishalhamdani11/knalpot-grand-prix on branch `main`.
- Repo contents verified after unzip: root files, `game/` files, and `screenshots/` files are present.

## Account-side steps not done by the agent

The agent did not sign any wallet/blockchain transaction, submit the make.fun entry, or claim rewards. Those steps remain with Faishal.
