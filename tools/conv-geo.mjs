import fs from 'node:fs';
import sharp from 'sharp';
const pairs = process.argv.slice(2);
for (const p of pairs) {
  const [src, out] = p.split('=');
  const img = sharp(src, { failOn: 'none' });
  const meta = await img.metadata();
  let pipe = img;
  if (meta.width && meta.width > 1400) pipe = pipe.resize({ width: 1400 });
  await pipe.webp({ quality: 88 }).toFile(out);
  console.log(src.split('/').pop(), '->', out.split('/').pop(), fs.statSync(src).size, '->', fs.statSync(out).size);
}
