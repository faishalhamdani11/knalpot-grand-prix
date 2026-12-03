# Knalpot Grand Prix

Original offline browser racing game prepared for the make.fun bounty **“Make the best racing game”**.

## Play locally

Open `game/index.html` in a desktop browser, or run:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies the static game into `out/game/`, copies screenshots into `out/screenshots/`, and writes `out/dossier.json` with the vendored make.fun library.

## Controls

- WASD / arrow keys: drive
- Space: brake
- R: restart
- P: pause
- M: toggle sound

## What is included

- `game/index.html`, `game/style.css`, `game/game.js`: complete static game, no network requests.
- `main.ts`: Node packaging script using the vendored make.fun dossier builder.
- `vendor/makefun-game.ts`: copied unchanged from the official starter kit.
- `screenshots/`: real renders of the game (`1-menu.png`, `2-race.png`, `3-finish.png`).
- `LICENSE`: MIT.

## Submission notes

Public repository: https://github.com/faishalhamdani11/knalpot-grand-prix

The official vendor file is included. Before any make.fun submission, Faishal still needs to handle the remaining account-side steps himself: raw session transcript export if the form requires it, wallet/keypair signing, submit, and claim. Bro prepared the game package and GitHub repository contents, but did not sign, submit, or claim anything.
