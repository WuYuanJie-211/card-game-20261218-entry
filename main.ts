// Entry program for BRINECROWN, make.fun "Make the best card game" bounty
// (best-card-game-20261218-0000), Node 22, standard library only.
//
// The playable game lives in game/ as plain static files. Running this file
// stages the hand-in: it mirrors game/ and screenshots/ into the output
// directory and asks the vendored make.fun library to write dossier.json
// there, exactly the bytes the scorer will rebuild and compare against.
// The grader mounts its output at /output; locally, point
// MAKEFUN_OUTPUT_DIR at a scratch folder instead:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function stageFolder(name: string): void {
  const from = join(root, name);
  const to = join(outputDir, name);
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) {
    cpSync(from, to, { recursive: true });
  }
}

mkdirSync(outputDir, { recursive: true });
stageFolder('game');
stageFolder('screenshots');

// Screenshots are ordered by name and the first is the cover, so validate
// the exact ordered set rather than just a count: a misnamed or reordered
// file would silently change which render judges see first.
const EXPECTED_SHOTS = ['1-clash.jpg', '2-title.jpg', '3-win.jpg', '4-loss.jpg'];
const shotNames = readdirSync(join(outputDir, 'screenshots'))
  .filter((n) => !n.startsWith('.'))
  .sort();
if (shotNames.length !== EXPECTED_SHOTS.length || shotNames.some((n, i) => n !== EXPECTED_SHOTS[i])) {
  throw new Error(`expected screenshots ${EXPECTED_SHOTS.join(', ')} in order, found ${shotNames.join(', ') || '(none)'}`);
}
let shotBytesTotal = 0;
for (const name of shotNames) {
  const bytes = statSync(join(outputDir, 'screenshots', name)).size;
  if (bytes > 262144) {
    throw new Error(`screenshot ${name} is ${bytes} bytes, over the 256 KiB gate limit`);
  }
  shotBytesTotal += bytes;
}

// Caps mirror the scorer's gate: the text cap shapes the dossier bytes, the
// rest refuse an entry the scorer would refuse anyway (screenshot count and
// size, game tree size, and the per-path byte limit).
const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
const dossierBytes = Buffer.byteLength(dossier, 'utf8');
const DOSSIER_CAP = 1572864; // 1.5 MiB total dossier limit for this bounty
if (dossierBytes > DOSSIER_CAP) {
  throw new Error(`dossier.json is ${dossierBytes} bytes, over the ${DOSSIER_CAP} total cap`);
}
console.log(
  `dossier.json: ${dossierBytes} bytes (${DOSSIER_CAP - dossierBytes} under the ${DOSSIER_CAP} cap), ` +
  `${shotNames.length} screenshots staged (${shotBytesTotal} bytes, cover ${shotNames[0]})`
);
