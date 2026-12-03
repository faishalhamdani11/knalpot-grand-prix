# Knalpot Grand Prix

Original offline browser racing game prepared for the make.fun bounty **“Make the best racing game”**.

## Play locally

Open `game/index.html` in a desktop browser, or run:

```sh
node main.ts
```

That copies the static game into `out/game/` and writes `out/dossier.json`.

## Controls

- WASD / arrow keys: drive
- Space: brake
- R: restart
- P: pause
- M: toggle sound

## What is included

- `game/index.html`, `game/style.css`, `game/game.js`: complete static game, no network requests.
- `main.ts`: Node packaging script.
- `screenshots/`: real renders of the game.
- `LICENSE`: MIT.

## Submission notes

This workspace contains the playable entry and screenshots. Before any make.fun submission, Faishal still needs to handle the account-side steps himself: public GitHub repository/source bundle ownership, the official kit/vendor file required by the bounty, session transcript upload, wallet/keypair signing, submit, and claim. Bro prepared the game package only and did not create accounts, sign, submit, or claim anything.
