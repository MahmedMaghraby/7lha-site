import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
const dir = path.join(process.cwd(), 'public', 'figures');
const pngs = fs.readdirSync(dir).filter((f) => f.endsWith('.png'));
console.log('pngs:', pngs.length);
for (const f of pngs) {
  const src = path.join(dir, f);
  const out = path.join(dir, f.replace(/\.png$/, '.webp'));
  const img = sharp(src, { failOn: 'none' });
  const meta = await img.metadata();
  let pipe = img;
  if (meta.width && meta.width > 1400) pipe = pipe.resize({ width: 1400 });
  await pipe.webp({ quality: 88 }).toFile(out);
  const before = fs.statSync(src).size, after = fs.statSync(out).size;
  fs.unlinkSync(src);
  console.log(f, '->', path.basename(out), before, '->', after);
}
