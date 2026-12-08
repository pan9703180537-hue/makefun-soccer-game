// Greenfield Cup — the hand-in program (Node 22, standard library only).
//
// The game is the static site under game/: index.html plus its ES modules,
// playable offline in a desktop browser with no build step and no network
// request. This program hands it in the make.fun way: it copies game/ and
// screenshots/ from beside this file into the output directory and writes
// dossier.json there, using the vendored, unmodified kit library
// (vendor/makefun-game.ts) and exactly the caps the competition's gate
// uses, so the dossier it writes is byte for byte the one the gate
// rebuilds. It reads only files inside its own repository, writes only
// inside the output directory, and is deterministic: two runs over the
// same repository write identical bytes.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// To play the game instead, serve the static files and open them:
//   node serve.ts   # then open http://localhost:8080

import {
  closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync,
  readSync, readdirSync, writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError,
  GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps for this bounty: only text_max_bytes shapes the dossier
// bytes; the rest refuse an entry the scorer would refuse — more than 4
// screenshots or one over 256 KiB, more than 993 entries or 48 MiB under
// game/, a path over 1000 bytes.
const GATE_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoDir, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoDir, 'screenshots'))) {
  cpSync(join(repoDir, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, GATE_CAPS));
  console.log('Greenfield Cup handed in: game/, screenshots/ and dossier.json written to ' + outputDir);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: no dossier.json written: ' + err.message);
  for (const line of findRefusals(outputDir)) console.error('  ' + line);
  process.exitCode = 1;
}

// ---- what buildDossier would refuse, every reason at once ----
//
// buildDossier stops at the first refusal, which hides the rest, so when it
// refuses this walks the same ground and lists every problem: a cap with
// the path over it and what was measured, or another rule a file breaks.
// It only reads directory listings and each screenshot's first 8 bytes.
function findRefusals(dir: string): string[] {
  const found: string[] = [];
  const fmt = (v: number): string => v.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');

  const entries: { rel: string; bytes: number; isDir: boolean }[] = [];
  const walk = (base: string, rel: string): void => {
    let listing: { name: string }[] = [];
    try {
      listing = readdirSync(rel === '' ? base : join(base, rel), { withFileTypes: true }) as never;
    } catch {
      found.push(`dossier: game/${rel === '' ? '' : rel + '/'} cannot be read`);
      return;
    }
    for (const e of listing as unknown as { name: string; isDirectory: () => boolean }[]) {
      const path = rel === '' ? e.name : `${rel}/${e.name}`;
      if (Buffer.byteLength(path) > GAME_PATH_MAX_BYTES) {
        found.push(`dossier cap: game/${path} is a path of ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(GAME_PATH_MAX_BYTES)})`);
      }
      const st = lstatSync(join(base, path));
      if (st.isDirectory()) {
        entries.push({ rel: path, bytes: 0, isDir: true });
        walk(base, path);
      } else if (st.isFile()) {
        entries.push({ rel: path, bytes: st.size, isDir: false });
      } else {
        found.push(`dossier: game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
      }
    }
  };

  if (!existsSync(gameDir) || !lstatSync(gameDir).isDirectory()) {
    found.push('dossier: game/ is missing or not a directory (it is a directory of static files, its index.html at its root)');
  } else {
    walk(gameDir, '');
    const files = entries.filter((e) => !e.isDir);
    if (entries.length > GATE_CAPS.game_max_files) {
      found.push(`dossier cap: game/ has ${fmt(entries.length)} files and directories (max ${fmt(GATE_CAPS.game_max_files)})`);
    }
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > GATE_CAPS.game_max_bytes) {
      found.push(`dossier cap: game/'s files come to ${fmt(total)} bytes (max ${fmt(GATE_CAPS.game_max_bytes)})`);
    }
    const index = files.find((f) => f.rel === 'index.html');
    if (index === undefined) found.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (index.bytes > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: game/index.html is ${fmt(index.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }

  const maxShots = Math.min(GATE_CAPS.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(GATE_CAPS.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsDir) || !lstatSync(shotsDir).isDirectory()) {
    found.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${fmt(maxShots)}): ${shots.join(', ')}`);
    const pngHead = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const bytes = lstatSync(path).size;
      if (bytes > maxShotBytes) found.push(`dossier cap: screenshots/${name} is ${fmt(bytes)} bytes (max ${fmt(maxShotBytes)})`);
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(pngHead) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }
  return found;
}
