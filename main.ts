// BRINECROWN hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ from beside this file into the output
// directory (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and writes
// dossier.json with buildDossier from the vendored make.fun library.
// It never writes into the repository itself, so it runs cleanly against a
// read-only repo mount. Serve the game locally with `node serve.ts`.
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: dossier text 160 KiB, at most 4 screenshots of 256 KiB,
// game/ at most 993 entries / 48 MiB / 1000-byte paths.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function stageEntryFiles(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
  }
}

function listFilesRecursively(dir: string, prefix: string, out: string[]): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) listFilesRecursively(join(dir, entry.name), rel, out);
    else out.push(rel);
  }
}

// When buildDossier refuses, name every file that breaks a cap we can measure
// locally (screenshot count/size, game file count/bytes/path length) so the
// local run explains itself; the grader keeps its own output from us.
function refusalReport(firstError: DossierError): string {
  const lines: string[] = [`dossier refused: ${firstError.message}`];
  const shotsDir = join(outputDir, 'screenshots');
  if (existsSync(shotsDir)) {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.'));
    if (shots.length > caps.screenshots.max) {
      lines.push(`dossier cap: screenshots holds ${shots.length} files, over the max of ${caps.screenshots.max}`);
    }
    for (const name of shots) {
      const size = statSync(join(shotsDir, name)).size;
      if (size > caps.screenshots.max_bytes) {
        lines.push(`dossier cap: screenshots/${name} is ${size} bytes, over the ${caps.screenshots.max_bytes}-byte cap`);
      }
    }
  }
  const gameDir = join(outputDir, 'game');
  const gameFiles: string[] = [];
  if (existsSync(gameDir)) listFilesRecursively(gameDir, '', gameFiles);
  if (gameFiles.length > caps.game_max_files) {
    lines.push(`dossier cap: game/ holds ${gameFiles.length} files, over the max of ${caps.game_max_files}`);
  }
  let gameBytes = 0;
  for (const rel of gameFiles) {
    gameBytes += statSync(join(gameDir, rel)).size;
    if (Buffer.byteLength(rel, 'utf8') > caps.game_path_max_bytes) {
      lines.push(`dossier cap: game/${rel} path is over ${caps.game_path_max_bytes} bytes`);
    }
  }
  if (gameBytes > caps.game_max_bytes) {
    lines.push(`dossier cap: game/ totals ${gameBytes} bytes, over the ${caps.game_max_bytes}-byte cap`);
  }
  return lines.join('\n');
}

stageEntryFiles();
try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  const dossierBytes = Buffer.byteLength(dossier, 'utf8');
  const dossierCap = 1572864; // 1.5 MiB total cap on dossier.json
  console.log(
    `dossier.json written: ${dossierBytes} bytes of ${dossierCap} cap (${dossierCap - dossierBytes} bytes margin)`,
  );
  if (dossierCap - dossierBytes < 122880) {
    console.error('warning: dossier margin under 120 KiB — shrink screenshots or source');
  }
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(err));
  process.exitCode = 1;
}
