// Bring any figure that is over budget back under it, without touching the rest.
// Run it by hand after a crop lands (the build reports which files are heavy):
//   NODE_PATH=/path/to/node_modules node tools/shrink-figures.mjs
// Budget is 150K. Nothing is upscaled, nothing is renamed, and a file that is
// already under budget is not re-encoded, so a re-run changes nothing.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const BUDGET = 150 * 1024;
const MIN_WIDTH = 900; // below this the Arabic in a stem stops being comfortable
const dir = path.join(process.cwd(), 'public', 'figures');

const files = fs.readdirSync(dir).filter((f) => f.endsWith('.webp'));
let touched = 0;
for (const f of files) {
  const file = path.join(dir, f);
  const before = fs.statSync(file).size;
  if (before <= BUDGET) continue;
  const img = sharp(file, { failOn: 'none' });
  const meta = await img.metadata();
  let width = meta.width;
  let out;
  for (;;) {
    out = await sharp(file, { failOn: 'none' })
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 82, effort: 6, smartSubsample: true })
      .toBuffer();
    if (out.length <= BUDGET || width <= MIN_WIDTH) break;
    width = Math.max(MIN_WIDTH, Math.round(width * 0.88));
  }
  if (out.length < before) {
    fs.writeFileSync(file, out);
    touched += 1;
    console.log(`${f}: ${Math.round(before / 1024)}K -> ${Math.round(out.length / 1024)}K (${meta.width}px -> ${width}px)`);
  } else {
    console.log(`${f}: ${Math.round(before / 1024)}K left alone, re-encode was not smaller`);
  }
}
console.log(`[figures] ${touched} file(s) shrunk, budget ${Math.round(BUDGET / 1024)}K`);
