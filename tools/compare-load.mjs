// Does a loader run agree with what the database holds?
//
//   node tools/compare-load.mjs --out /workspace/load-out
//
// Compares the marks and totals in the loader's payloads against the stored
// rows. This is the check that says a load is safe to post: every question's
// mark identical, every paper's total identical, and the papers that are meant
// to have no total still without one.
import fs from 'node:fs';
import path from 'node:path';
import { SUPABASE_URL as U, SUPABASE_ANON_KEY as K } from '../src/lib/supabase-public.js';

const args = process.argv.slice(2);
const outDir = args.includes('--out') ? args[args.indexOf('--out') + 1] : '/workspace/load-out';

const get = async (p) => {
  const res = await fetch(`${U}/rest/v1/${p}`, { headers: { apikey: K, Authorization: `Bearer ${K}` } });
  if (!res.ok) throw new Error(`${p}: ${res.status} ${await res.text()}`);
  return res.json();
};
const all = async (p) => {
  const out = [];
  for (let off = 0; ; off += 1000) {
    const page = await get(`${p}&limit=1000&offset=${off}`);
    out.push(...page);
    if (page.length < 1000) return out;
  }
};

const read = (name) => JSON.parse(fs.readFileSync(path.join(outDir, name), 'utf8'));
const outQuestions = read('questions.json');
const outPapers = read('papers.json');
const papers = await all('papers?select=id,slug,total_marks');
const questions = await all('questions?select=external_id,paper_id,question_no,marks');

const paperById = Object.fromEntries(papers.map((p) => [p.id, p]));
const storedByKey = {};
for (const q of questions) {
  const p = paperById[q.paper_id];
  if (p) storedByKey[`${p.slug}|${q.question_no}`] = q;
}
const storedById = Object.fromEntries(questions.map((q) => [q.external_id, q]));

let same = 0;
const diff = [];
let absent = 0;
for (const q of outQuestions) {
  const stored = storedById[q.external_id] || storedByKey[`${q.paper_slug}|${q.question_no}`];
  if (!stored) { absent++; continue; }
  if (Number(stored.marks) === Number(q.marks)) same++;
  else diff.push({ id: q.external_id, stored: stored.marks, payload: q.marks });
}
console.log('questions in the payload:', outQuestions.length, '| marks identical:', same, '| different:', diff.length, '| not in the database yet:', absent);
if (diff.length) console.log('  first differences:', JSON.stringify(diff.slice(0, 10)));

const storedPaper = Object.fromEntries(papers.map((p) => [p.slug, p]));
let pSame = 0;
const pDiff = [];
for (const p of outPapers) {
  const s = storedPaper[p.slug];
  if (!s) { pDiff.push({ slug: p.slug, why: 'not in the database yet' }); continue; }
  if (Number(s.total_marks) === Number(p.total_marks)) pSame++;
  else pDiff.push({ slug: p.slug, stored: s.total_marks, payload: p.total_marks });
}
console.log('papers in the payload:', outPapers.length, '| totals identical:', pSame, '| different:', pDiff.length, JSON.stringify(pDiff.slice(0, 10)));

const outSlugs = new Set(outPapers.map((p) => p.slug));
const emptyStored = papers.filter((p) => p.total_marks === null).map((p) => p.slug);
const wronglyGiven = emptyStored.filter((s) => outSlugs.has(s));
console.log('papers stored with an empty total:', emptyStored.length, '| the payload gives them one anyway:', wronglyGiven.length, wronglyGiven);
process.exitCode = diff.length || pDiff.filter((d) => !d.why).length || wronglyGiven.length ? 1 : 0;
