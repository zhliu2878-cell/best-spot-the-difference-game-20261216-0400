// Lantern Alley hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json there with the vendored make.fun
// library, so the judge reads exactly the files the player plays.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output and
// MAKEFUN_BOT_DIR may name the repository when the working directory
// is somewhere else (the grader runs with cwd=/ on a read-only copy).

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = process.env.MAKEFUN_BOT_DIR ?? fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty: dossier text, screenshot count and
// size, and the game/ tree limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function clearContents(dir: string): void {
  // Empty the output directory without removing the directory itself:
  // in the grader it is a mount point owned by root, and removing or
  // chmod-ing it fails. Only entries inside it are touched.
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

function makeReadable(dir: string): void {
  // The grader collects outputs as a different user, so every file and
  // folder we created must be world-readable. The output root itself
  // is never chmod-ed (it may be root-owned in the sandbox).
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      chmodSync(path, 0o755);
      makeReadable(path);
    } else {
      chmodSync(path, 0o644);
    }
  }
}

function main(): void {
  for (const part of ['game', 'screenshots']) {
    if (!existsSync(join(repoDir, part))) {
      console.error(`main.ts: ${part}/ is missing beside the entrypoint`);
      process.exitCode = 1;
      return;
    }
  }
  mkdirSync(outDir, { recursive: true });
  clearContents(outDir);
  cpSync(join(repoDir, 'game'), join(outDir, 'game'), { recursive: true });
  cpSync(join(repoDir, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  makeReadable(outDir);
  const shots = readdirSync(join(outDir, 'screenshots')).filter((n) => !n.startsWith('.'));
  console.log(
    'Lantern Alley: game/, ' + shots.length + ' screenshots and dossier.json (' +
    dossier.length + ' bytes) written to ' + outDir,
  );
}

main();
