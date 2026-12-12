// Tideforge Ascent entrypoint (Node 22, standard library only).
// The playable game is the self-contained page in game/index.html and the
// staged renders live in screenshots/. This program copies both trees into
// the output directory and writes dossier.json there with the vendored
// make.fun library. Output: $ENTRY_OUT, else $MAKEFUN_OUTPUT_DIR, else
// /output. No network, clock, or randomness: two runs are byte-identical.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.ENTRY_OUT || process.env.MAKEFUN_OUTPUT_DIR || '/output';

function listFiles(dir: string, prefix = ''): string[] {
  const found: string[] = [];
  const entries = readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const rel = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) found.push(...listFiles(join(dir, entry.name), rel));
    else if (entry.isFile()) found.push(rel);
    else throw new Error(`main.ts: ${rel} is not a plain file or directory`);
  }
  return found;
}

function copyTree(name: string): void {
  const src = join(here, name);
  const dst = join(out, name);
  mkdirSync(dst, { recursive: true });
  for (const rel of listFiles(src)) {
    const target = join(dst, rel);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, readFileSync(join(src, rel)));
  }
}

mkdirSync(out, { recursive: true });
copyTree('game');
copyTree('screenshots');

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
