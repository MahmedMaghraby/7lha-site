// Pull the published content out of Supabase into src/data/supabase/index.js.
//
// Runs before `astro build` (see package.json). With no SUPABASE_URL or
// SUPABASE_ANON_KEY in the environment it leaves the previous snapshot alone,
// so a local build or a machine without the keys still builds from the question
// files in src/data/questions/.
import fs from 'node:fs';
import path from 'node:path';

const URL_BASE = process.env.SUPABASE_URL || process.env.PUBLIC_SUPABASE_URL || '';
const KEY = process.env.SUPABASE_ANON_KEY || process.env.PUBLIC_SUPABASE_ANON_KEY || '';
const OUT = path.join(process.cwd(), 'src/data/supabase/index.js');

// THE PAPER MERGE MAP. Read this before you touch the papers table.
//
// Ministry guidance models 1 and 2 were imported in slices: three papers each,
// all carrying the same display name, so the site showed three papers called
// «النموذج الاسترشادي الأول» with 10, 3 and 6 questions and no way to tell them
// apart. They are one paper each. The six slice slugs are mapped onto two paper
// slugs here, at fetch time: the rows keep their original question numbers, the
// slice URLs redirect (see astro.config.mjs), and the two papers that are now
// empty (physics-batch7, physics-batch8) are held out of the site because every
// row in them is flagged.
//
// The DATABASE still holds the six slice rows under their original slugs. This
// map is the only thing joining them, so if you edit, rename or re-import those
// papers in Supabase, change this map in the same commit or the site will show
// the slices again. When the service key is available we consolidate the table
// and this map goes away.
const PAPER_MERGE = {
  'physics-batch1': { slug: 'physics_model1_2026', label: 'النموذج الاسترشادي الأول' },
  'physics-batch2': { slug: 'physics_model1_2026' },
  'physics-batch3': { slug: 'physics_model1_2026' },
  'physics-batch4': { slug: 'physics_model2_2026', label: 'النموذج الاسترشادي الثاني' },
  'physics-batch5': { slug: 'physics_model2_2026' },
  'physics-batch6': { slug: 'physics_model2_2026' },
};
const mergedSlug = (slug) => (PAPER_MERGE[slug] ? PAPER_MERGE[slug].slug : slug);


const get = async (table, query = 'select=*') => {
  const out = [];
  const page = 1000; // PostgREST caps a response at 1000 rows
  for (let from = 0; ; from += page) {
    // limit/offset, not Range: PostgREST here ignores the Range header and
    // returns the first page again, which silently truncates the bank.
    const res = await fetch(`${URL_BASE.replace(/\/$/, '')}/rest/v1/${table}?${query}&limit=${page}&offset=${from}`, {
      headers: {
        apikey: KEY,
        Authorization: `Bearer ${KEY}`,
      },
    });
    if (!res.ok) throw new Error(`${table}: ${res.status} ${await res.text()}`);
    const rows = await res.json();
    out.push(...rows);
    if (rows.length < page) break;
  }
  return out;
};


// How many rows the database says it has, without downloading them.
const countRows = async (table) => {
  try {
    const res = await fetch(`${URL_BASE.replace(/\/$/, '')}/rest/v1/${table}?select=id&limit=1`, {
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, Prefer: 'count=exact', Range: '0-0', 'Range-Unit': 'items' },
    });
    const range = res.headers.get('content-range') || '';
    const total = Number(range.split('/')[1]);
    return Number.isFinite(total) ? total : null;
  } catch (e) {
    return null;
  }
};

const snapshotCount = () => {
  try {
    const body = fs.readFileSync(OUT, 'utf8');
    const start = body.indexOf('[', body.indexOf('"questions"'));
    let depth = 0;
    let n = 0;
    for (let i = start; i < body.length; i++) {
      const ch = body[i];
      if (ch === '{') { if (depth === 0) n++; depth++; }
      else if (ch === '}') depth--;
      else if (ch === ']' && depth === 0) break;
    }
    return n;
  } catch (e) {
    return 0;
  }
};

const main = async () => {
  if (!URL_BASE || !KEY) {
    console.log('[content] no Supabase env vars, keeping the local question files');
    return;
  }
  const [subjects, papers, chapters, questions] = await Promise.all([
    get('subjects', 'select=*&order=sort_order'),
    get('papers', 'select=*'),
    get('chapters', 'select=*&order=sort_order'),
    get('questions', 'select=*&order=paper_id,question_no'),
  ]);

  const subjById = new Map(subjects.map((s) => [s.id, s]));
  const paperById = new Map(papers.map((p) => [p.id, p]));
  const chapterById = new Map(chapters.map((c) => [c.id, c]));

  const snapshot = {
    built_at: new Date().toISOString(),
    subjects: subjects.map((s) => ({
      slug: s.slug,
      name_ar: s.name_ar || s.slug,
      name_en: s.name_en || '',
      stream: s.stream || 'science',
      unit_name: s.unit_name || 'باب',
      unit_plural: s.unit_plural || 'أبواب',
      sort_order: s.sort_order ?? 0,
    })),
    papers: papers.map((p) => {
      const s = subjById.get(p.subject_id);
      const merge = PAPER_MERGE[p.slug];
      return {
        slug: merge ? merge.slug : p.slug,
        subject_slug: s ? s.slug : '',
        label: (merge && merge.label) || p.label || p.slug,
        name_ar: (merge && merge.label) || p.name_ar || '',
        year: p.year ? String(p.year) : '',
        kind: p.kind || 'model',
        url: p.url || '',
        merged_from: merge ? [p.slug] : [],
      };
    }).reduce((list, p) => {
      // A slice that lands on a slug already listed folds into it: the first
      // slice supplies the label and the PDF, the rest only add their rows.
      const seen = list.find((x) => x.slug === p.slug);
      if (seen) { seen.merged_from = [...seen.merged_from, ...p.merged_from]; return list; }
      list.push(p);
      return list;
    }, []),
    chapters: chapters.map((c) => {
      const s = subjById.get(c.subject_id);
      return {
        subject_slug: s ? s.slug : '',
        number: c.number ?? c.sort_order ?? 0,
        name_ar: c.name_ar || '',
      };
    }),
    questions: questions.map((q) => {
      const p = paperById.get(q.paper_id);
      const c = chapterById.get(q.chapter_id);
      const s = subjById.get(q.subject_id);
      return {
        external_id: q.external_id || q.id,
        subject_slug: s ? s.slug : '',
        paper_slug: p ? mergedSlug(p.slug) : '',
        chapter_number: c ? (c.number ?? c.sort_order ?? 0) : 0,
        chapter_name: c ? c.name_ar : '',
        question_no: q.question_no,
        type: q.type || 'mcq',
        question_text: q.question_text,
        choice_a: q.choice_a, choice_b: q.choice_b, choice_c: q.choice_c, choice_d: q.choice_d,
        choice_e: q.choice_e || '',
        correct_choice: q.correct_choice,
        solution_ar: q.solution_ar,
        hint_ar: q.hint_ar,
        final_answer: q.final_answer,
        key_terms: q.key_terms || [],
        image: q.image || '',
        image_alt: q.image_alt || '',
        // Held rows travel with the snapshot so the build can count them, and
        // the build drops them from the pages. Clearing a flag shows the row
        // again on the next build without re-fetching.
        flagged: q.flagged === true || q.flagged === 'true',
        flag_reason: q.flag_reason || '',
      };
    }),
  };

  const dbTotal = await countRows('questions');
  const prevCount = snapshotCount();
  if (prevCount > snapshot.questions.length) {
    console.log(`[content] fetch returned ${snapshot.questions.length} questions but the snapshot on disk has ${prevCount} — keeping the snapshot`);
    return;
  }
  const expected = dbTotal || snapshot.questions.length;
  if (snapshot.questions.length < expected * 0.9) {
    throw new Error(`partial content: ${snapshot.questions.length} of ${expected} questions. Keeping the last good deploy.`);
  }

  const body = `// Generated by tools/fetch-content.mjs from Supabase at ${snapshot.built_at}.
// Do not edit by hand: run the build again instead.
export default ${JSON.stringify(snapshot)};
`;
  fs.writeFileSync(OUT, body, 'utf8');
  console.log(`[content] ${snapshot.subjects.length} subjects, ${snapshot.papers.length} papers, ${snapshot.chapters.length} chapters, ${snapshot.questions.length} questions`);
};

main().catch((e) => {
  console.error('[content] fetch failed, keeping the local question files:', e.message);
  process.exitCode = 0; // never fail a build over the database
});
