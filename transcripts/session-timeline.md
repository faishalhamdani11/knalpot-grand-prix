# Session timeline — Knalpot Grand Prix

This file records the build/submission-preparation timeline for the AI coding-agent session. It is a readable session record; if the bounty form requires raw transcripts, attach the exported session transcript as well.

## Timeline (Asia/Jakarta, 3 Dec 2026)

- 22:24 — Faishal asked Bro to find suitable make.fun bounties.
- 22:27 — Faishal chose the racing game bounty.
- 22:29 — Bro built **Knalpot Grand Prix** locally: static browser game in `game/`, `main.ts`, README, LICENSE, and three screenshots. Verification passed with `node --check game/game.js` and `node main.ts`.
- 22:30 — Faishal asked Bro to prepare submission steps. Bro added `SUBMIT-CHECKLIST.txt` and `SUBMISSION-NOTES.md`.
- 22:32–22:33 — Faishal said he did not understand the submit process and wanted Bro to handle it, with wallet signing left to him. Bro prepared a local Git repo, `.gitignore`, and `LANGKAH-SUPER-SIMPEL.txt`.
- 22:37–22:39 — Faishal opened GitHub as `faishalhamdani11` and created the public repository `knalpot-grand-prix`.
- 22:45–22:51 — The first upload contained only a zip; it was deleted. iPhone file picker could not select folders, so Bro prepared a root zip and a GitHub Actions unzip workflow.
- 22:53 — Faishal authorized Bro to log in with his GitHub for the repo upload task.
- 22:54–22:55 — GitHub login was completed through the secure entry flow and a one-time code supplied by Faishal for that sign-in step.
- 23:09 — Browser task completed: uploaded `knalpot-grand-prix-root.zip`, created `.github/workflows/unzip.yml`, ran the workflow successfully, and verified repo contents.
- 23:10 — Faishal asked to continue preparing the make.fun submission. Bro added `MAKEFUN-SUBMIT-PACKAGE.txt`, `dossier.json`, updated README, and added `transcripts/session-summary.md`.
- 23:11–23:14 — Faishal asked Bro to sync to GitHub. Browser task uploaded the submit package/dossier, updated README, and created `transcripts/session-summary.md`.
- 23:14 — Faishal asked Bro to check the official vendor kit. Bro verified from the bounty page that `vendor/makefun-game.ts` must be copied from the kit unchanged and confirmed the file is still missing.
- 23:16 — Faishal asked Bro to handle everything except wallet signing.

## Current status

- Public repo: https://github.com/faishalhamdani11/knalpot-grand-prix
- Entry files present: `main.ts`, `game/`, `screenshots/`, README, LICENSE, dossier, submit package, session summary.
- Still missing before final submission: `vendor/makefun-game.ts` from the official kit, raw transcript export if required by the form, and Faishal's wallet signing/submission/claim steps.
- The agent has not signed any wallet/blockchain transaction, submitted the make.fun entry, or claimed rewards.
