// يشوف كل لون hex في src/ ويطلع اللي هويته أخضر (٨٠–١٧٠).
// الأخضر المسموح: حالات «الإجابة الصح» بس، بالاسم.
import fs from 'fs';
import path from 'path';

// المسموح: توكنز «الإجابة الصح» بس (نهاري وليلي) — مش جزء من الباليتة.
const ALLOW = new Set(['0e7a4f', '0b6653', '4ade9b', '0c2a22', 'e7f4ec', '2f7a52', 'e3f0e8']);
const hex2hsl = (hex) => {
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2, d = max - min;
  if (!d) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0));
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s, l];
};

const walk = (dir, out = []) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!/node_modules|\.git/.test(p)) walk(p, out); }
    else if (/\.(css|astro|js|jsx|mjs|ts)$/.test(e.name)) out.push(p);
  }
  return out;
};

const hits = new Map();
for (const f of walk('src')) {
  const text = fs.readFileSync(f, 'utf8');
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    for (const m of line.matchAll(/#([0-9a-fA-F]{6})\b/g)) {
      const hex = m[1].toLowerCase();
      if (ALLOW.has(hex)) continue;
      const [h, s, l] = hex2hsl(hex);
      if (h >= 80 && h <= 170 && s > 0.12) {
        if (!hits.has(hex)) hits.set(hex, []);
        hits.get(hex).push(`${f}:${i + 1}`);
      }
    }
  });
}

if (!hits.size) { console.log('نضيف: مفيش ولا لون أخضر في src/'); process.exit(0); }
console.log('أخضر لسه موجود:', hits.size, 'لون');
for (const [hex, where] of [...hits].sort((a, b) => b[1].length - a[1].length)) {
  console.log(`#${hex}  ×${where.length}  ${where.slice(0, 3).join(' , ')}`);
}
