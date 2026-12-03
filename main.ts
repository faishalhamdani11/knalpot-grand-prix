import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const out = join(root, 'out');
mkdirSync(out, { recursive: true });
cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
writeFileSync(join(out, 'dossier.json'), JSON.stringify({
  title: 'Knalpot Grand Prix',
  bounty: 'Make the best racing game',
  bountyUrl: 'https://make.fun/bounty/best-racing-game-20261202-2000',
  game: 'game/index.html',
  screenshots: ['screenshots/menu.png', 'screenshots/race.png', 'screenshots/finish.png'],
  controls: 'WASD/arrow keys drive, Space brake, R restart, P pause, M sound',
  laps: 3,
  cars: 5,
  offline: true
}, null, 2));
console.log('Knalpot Grand Prix packaged to out/');
