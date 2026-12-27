// What the published content actually says about marks, straight from the database.
//
//   node tools/inspect-marks.mjs
//
// Prints the counts and the mark distribution, and whether every paper's stored
// total still equals the sum of its questions' stored marks. It reads with the
// anon key (the same one the site ships), so it needs no secret and can be run
// by anyone reviewing the content.
import { SUPABASE_URL as U, SUPABASE_ANON_KEY as K } from '../src/lib/supabase-public.js';

const get = async (path) => {
  const res = await fetch(`${U}/rest/v1/${path}`, { headers: { apikey: K, Authorization: `Bearer ${K}` } });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
  return res.json();
};

const all = async (path) => {
  const out = [];
  for (let off = 0; ; off += 1000) {
    const page = await get(`${path}&limit=1000&offset=${off}`);
    out.push(...page);
    if (page.length < 1000) return out;
  }
};

const papers = await all('papers?select=id,slug,total_marks,mark_scheme,marks_source');
const questions = await all('questions?select=external_id,paper_id,question_no,type,marks');

const count = (list, key) => list.reduce((a, x) => ((a[x[key]] = (a[x[key]] || 0) + 1), a), {});
console.log('papers', papers.length, '| questions', questions.length);
console.log('schemes:', count(papers, 'mark_scheme'));
console.log('question marks:', count(questions, 'marks'));
console.log('question types:', count(questions, 'type'));
console.log('questions with no marks:', questions.filter((q) => q.marks === null).length);

const sum = {};
for (const q of questions) sum[q.paper_id] = (sum[q.paper_id] || 0) + (Number(q.marks) || 0);
let match = 0;
const wrong = [];
const empty = [];
for (const p of papers) {
  const s = sum[p.id];
  if (s === undefined) { empty.push(p.slug); continue; }
  if (Number(p.total_marks) === s) match++;
  else wrong.push({ slug: p.slug, total: p.total_marks, sum: s });
}
console.log('papers whose total equals the sum of their questions:', match, 'of', papers.length);
console.log('papers with no questions (total stays empty):', empty.length, empty);
console.log('mismatched totals:', wrong.length, JSON.stringify(wrong.slice(0, 10)));
process.exitCode = wrong.length || questions.some((q) => q.marks === null) ? 1 : 0;
