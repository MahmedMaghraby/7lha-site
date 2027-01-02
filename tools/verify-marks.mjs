// Does every stored mark match the scheme its paper prints?
//
//   SUPABASE_SERVICE_KEY=... node tools/verify-marks.mjs
//   node tools/verify-marks.mjs --snapshot marks-snapshot.json
//
// Reads the mark_schemes table (and the papers' scheme bindings) and recomputes
// each question's mark from its question number, then compares against what is
// stored. A mismatch means a row was written by something other than the loader,
// or the scheme changed after the rows landed. Exit code 1 when anything differs.
import fs from 'node:fs';
import { SUPABASE_URL as U, SUPABASE_ANON_KEY as K } from '../src/lib/supabase-public.js';

const args = process.argv.slice(2);
const snapshotAt = args.includes('--snapshot') ? args[args.indexOf('--snapshot') + 1] : null;
const S = process.env.SUPABASE_SERVICE_KEY || '';

const get = async (path, key) => {
  const res = await fetch(`${U}/rest/v1/${path}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
  return res.json();
};
const all = async (path, key) => {
  const out = [];
  for (let off = 0; ; off += 1000) {
    const page = await get(`${path}&limit=1000&offset=${off}`, key);
    out.push(...page);
    if (page.length < 1000) return out;
  }
};

let schemes;
let printed;
if (snapshotAt) {
  const blob = JSON.parse(fs.readFileSync(snapshotAt, 'utf8'));
  schemes = Array.isArray(blob) ? blob : blob.schemes || [];
  printed = Array.isArray(blob) ? {} : blob.papers || {};
} else {
  if (!S) {
    console.error('set SUPABASE_SERVICE_KEY (the anon key cannot read mark_schemes), or pass --snapshot FILE');
    process.exit(2);
  }
  schemes = await get('mark_schemes?select=*', S);
  printed = Object.fromEntries((await get('papers?select=slug,mark_scheme', S)).map((p) => [p.slug, p.mark_scheme]));
}

const bySlug = Object.fromEntries(schemes.map((s) => [s.slug, s]));
const papers = await all('papers?select=id,slug,total_marks,mark_scheme', K);
const questions = await all('questions?select=external_id,paper_id,question_no,marks', K);
const paperById = Object.fromEntries(papers.map((p) => [p.id, p]));

const marksFor = (scheme, no) => {
  const n = Number(no);
  for (const s of scheme.sections || []) {
    if (n >= Number(s.from) && n <= Number(s.to)) return Number(s.marks);
  }
  return null;
};

let ok = 0;
const diffs = [];
const uncovered = [];
const sums = {};
for (const q of questions) {
  const p = paperById[q.paper_id];
  const slug = p && (p.mark_scheme || printed[p.slug]);
  const scheme = slug && bySlug[slug];
  if (!scheme) { diffs.push({ id: q.external_id, why: 'paper has no scheme', slug: p && p.slug }); continue; }
  const m = marksFor(scheme, q.question_no);
  if (m === null) { uncovered.push({ id: q.external_id, no: q.question_no, scheme: slug }); continue; }
  sums[q.paper_id] = (sums[q.paper_id] || 0) + m;
  if (m === q.marks) ok++;
  else diffs.push({ id: q.external_id, no: q.question_no, scheme: slug, stored: q.marks, fromScheme: m });
}
console.log('questions checked against their scheme:', questions.length);
console.log('  matching:', ok, '| different:', diffs.length, '| number outside every section:', uncovered.length);
if (diffs.length) console.log('  first differences:', JSON.stringify(diffs.slice(0, 10)));
if (uncovered.length) console.log('  first uncovered:', JSON.stringify(uncovered.slice(0, 10)));

let totOk = 0;
const totBad = [];
for (const p of papers) {
  const s = sums[p.id];
  if (s === undefined) continue; // no questions: the total is meant to stay empty
  if (Number(p.total_marks) === s) totOk++;
  else totBad.push({ slug: p.slug, stored: p.total_marks, fromScheme: s });
}
console.log('papers whose stored total equals the scheme sum:', totOk, '| different:', totBad.length, JSON.stringify(totBad.slice(0, 10)));
process.exitCode = diffs.length || uncovered.length || totBad.length ? 1 : 0;
