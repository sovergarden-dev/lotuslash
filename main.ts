import { cpSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

function verifyRacePhotos(directory: string) {
  const required = ['1-swing.jpg', '2-grid.jpg', '3-finish.jpg'];
  const entries = readdirSync(directory).sort();
  if (entries.length !== required.length || entries.some((name, i) => name !== required[i])) throw new Error('The race needs its swing, grid and finish photos.');
  for (const name of required) {
    const photo = join(directory, name);
    const stat = lstatSync(photo);
    if (!stat.isFile() || stat.size > 262144) throw new Error(`Invalid photo file: ${name}`);
    const bytes = readFileSync(photo);
    if (bytes.length < 12 || bytes.readUInt16BE(0) !== 0xffd8 || bytes.readUInt16BE(bytes.length - 2) !== 0xffd9) throw new Error(`Incomplete JPEG: ${name}`);
    let frame = false;
    for (let p = 2; p + 9 < bytes.length && bytes[p] === 0xff;) {
      const marker = bytes[p + 1];
      if (marker === 0xda) break;
      if (marker === 0xff) { p++; continue; }
      const size = bytes.readUInt16BE(p + 2);
      if (size < 2 || p + size + 2 > bytes.length) break;
      if (marker >= 0xc0 && marker <= 0xc2) {
        frame = bytes.readUInt16BE(p + 5) === 800 && bytes.readUInt16BE(p + 7) === 1280;
        break;
      }
      p += size + 2;
    }
    if (!frame) throw new Error(`Expected a 1280 by 800 camera frame: ${name}`);
  }
}

const base = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const caps: DossierCaps = { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, game_max_files: 993, game_max_bytes: 50331648, game_path_max_bytes: 1000 };
verifyRacePhotos(join(base, 'screenshots'));
mkdirSync(output, { recursive: true });
for (const directory of ['game', 'screenshots']) cpSync(join(base, directory), join(output, directory), { recursive: true });
writeFileSync(join(output, 'dossier.json'), buildDossier(output, caps));
