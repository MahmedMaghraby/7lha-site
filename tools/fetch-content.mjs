// Pull the published content out of Supabase into src/data/supabase/index.js.
//
// Runs before `astro build` (see package.json). With no SUPABASE_URL or
// SUPABASE_ANON_KEY in the environment it leaves the previous snapshot alone,
// so a local build or a machine without the keys still builds from the question
// files in src/data/questions/.
import fs from 'node:fs';
import path from 'node:path';
import { qidOf } from './qid.mjs';
import { HIDDEN_PAPERS } from '../src/lib/hidden-papers.js';

// معرّف ثابت لكل سؤال: هاش على (الورقة + النص + الاختيارات) بعد تطبيع.
// الرقم بيتغيّر مع أي إدخال أو حذف، والهاش لأ.
const contentQid = (q) => qidOf(
  String(q.paper_slug || ''),
  String(q.question_text || '') + '\u0001' +
    [q.choice_a, q.choice_b, q.choice_c, q.choice_d, q.choice_e].map((x) => String(x || '')).join('|'),
);

// كل صف بياخد qid، والتكرار الحرفي بياخد -2 و -3 بترتيب ظهوره.
const ensureQids = (rows) => {
  const seen = new Map();
  for (const r of rows) {
    if (!r.qid) r.qid = contentQid(r);
    const n = (seen.get(r.qid) || 0) + 1;
    seen.set(r.qid, n);
    if (n > 1) r.qid = r.qid.replace(/-\d+$/, '') + '-' + n;
  }
  return rows;
};

// append-only: المعرّف بيدخل مرة واحدة ورقمه مايتغيّرش، والسؤال اللي بيتشال بيفضل.
const updateManifest = (rows) => {
  const MAN = path.join(process.cwd(), 'src/data/qid-manifest.json');
  let man = { version: 1, next: 0, ids: {} };
  try {
    const prev = JSON.parse(fs.readFileSync(MAN, 'utf8'));
    if (prev && prev.ids && typeof prev.next === 'number') man = prev;
  } catch (e) {}
  let added = 0;
  for (const q of rows) {
    if (!q.qid) continue;
    if (!(q.qid in man.ids)) { man.ids[q.qid] = man.next++; added += 1; }
  }
  const tmp = `${MAN}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(man), 'utf8');
  fs.renameSync(tmp, MAN);
  console.log(`[content] qid manifest: ${Object.keys(man.ids).length} ids (${added} new)`);
  return man;
};

// The anon key is public by design — it already ships in the browser bundle
// (src/lib/supabase-public.js) — so the build reads it from there when the
// environment has none. That is what makes the Cloudflare build fetch the
// database on its own: without it the snapshot was only ever refreshed by hand,
// and every content correction since the last manual refresh stayed invisible to
// students while the site kept serving the old answer.
const PUBLIC = await import('../src/lib/supabase-public.js').catch(() => null);
const URL_BASE = process.env.SUPABASE_URL || process.env.PUBLIC_SUPABASE_URL || (PUBLIC && PUBLIC.SUPABASE_URL) || '';
const KEY = process.env.SUPABASE_ANON_KEY || process.env.PUBLIC_SUPABASE_ANON_KEY || (PUBLIC && PUBLIC.SUPABASE_ANON_KEY) || '';
const OUT = path.join(process.cwd(), 'src/data/supabase/index.js');

// The physics paper merge is DONE IN THE DATABASE (26 Dec 2026): the six
// slice papers (physics-batch1..6) were merged into physics_model1_2026 and
// physics_model2_2026, and the empty slice rows are kept only so old links
// resolve. There is no merge map here any more, and there must not be one
// again: the database is the single source. Do not re-import the slices.


const get = async (table, query = 'select=*') => {
  const out = [];
  const page = 250; // ١٠٠٠ صف = ٢ ميجا في الطلب الواحد وبتقرب من statement timeout (57014). ٢٥٠ بتخلص في ~١٫٣ ث
  // keyset بدل offset: offset على ٢٨ ألف صف بيعمل فرز كامل كل صفحة، والقاعدة
  // تحت الحمل بترمي statement timeout (57014). keyset بيمشي على الفهرس.
  let lastId = null;
  for (let from = 0; ; from += page) {
    // limit/offset, not Range: PostgREST here ignores the Range header and
    // returns the first page again, which silently truncates the bank.
    const keyset = lastId ? `&id=gt.${encodeURIComponent(lastId)}` : '';
    const pageQuery = `${query}${keyset}&limit=${page}`;
    const res = await fetch(`${URL_BASE.replace(/\/$/, '')}/rest/v1/${table}?${pageQuery}`, {
      headers: {
        apikey: KEY,
        Authorization: `Bearer ${KEY}`,
      },
    });
    if (!res.ok) throw new Error(`${table}: ${res.status} ${await res.text()}`);
    let rows = await res.json();
    // The API has returned an empty page mid-table under load. Ask twice more
    // with a short pause before believing the table ended here.
    for (let attempt = 0; !rows.length && attempt < 2; attempt += 1) {
      await new Promise((r) => setTimeout(r, 300));
      const again = await fetch(`${URL_BASE.replace(/\/$/, '')}/rest/v1/${table}?${pageQuery}`, {
        headers: { apikey: KEY, Authorization: `Bearer ${KEY}` },
      });
      if (again.ok) rows = await again.json();
    }
    out.push(...rows);
    if (rows.length < page) break;
    const tail = rows[rows.length - 1];
    if (!tail || tail.id == null) break; // جدول مفيهوش id: منقدرش نكمل keyset
    lastId = tail.id;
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
    // A content table is never empty: a 0 here is a bad header, not a fact.
    return Number.isFinite(total) && total > 0 ? total : null;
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

// Dimensions from a WebP header, without a decoder: VP8, VP8L and VP8X all
// carry the canvas size near the front of the file.
const webpSize = (file) => {
  try {
    const b = fs.readFileSync(file);
    if (b.length < 30 || b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') return null;
    const chunk = b.toString('ascii', 12, 16);
    if (chunk === 'VP8 ') {
      const off = 26;
      return { w: b.readUInt16LE(off) & 0x3fff, h: b.readUInt16LE(off + 2) & 0x3fff };
    }
    if (chunk === 'VP8L') {
      const bits = b.readUInt32LE(21);
      return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 };
    }
    if (chunk === 'VP8X') {
      return { w: (b.readUIntLE(24, 3)) + 1, h: (b.readUIntLE(27, 3)) + 1 };
    }
    return null;
  } catch (e) {
    return null;
  }
};

const SNAPSHOT_FILE = path.join(process.cwd(), 'tools/content-snapshot.json');

// Writes the two generated files. A live pull and a cached build both come through here, so
// they produce the same output: a cached build that wrote a different shape would publish a
// site that disagrees with the one the database describes.
function writeOutputs(snapshot) {
  // مفيش ملف موديول هنا بقصد: السنابشوت بيتقرا من tools/content-snapshot.json
  // بـfs وقت البناء. لو اتحوّل لموديول، الـbundler بيشيل الـ٢٥ ميجا في حزمة
  // الـWorker وده بيموّت البناء وبيحمّل الأسئلة في مكان مش محتاجها.

  // آخر الأوراق اللي اتضافت وعندها أسئلة — ملف صغير للجرس في الهيدر.
  // (استيراد الـsnapshot الكامل في كومبوننت بيتحط في كل صفحة كان هيتقل البناء.)
  {
    const withQ = new Set(snapshot.questions.map((q) => q.paper_slug));
    const subjBySlug = new Map(snapshot.subjects.map((s) => [s.slug, s]));
    const now = Date.now();
    const recent = snapshot.papers
      .filter((p) => p && p.created_at && withQ.has(p.slug))
      .map((p) => ({ slug: p.slug, at: String(p.created_at), label: p.label || p.slug, subject: (subjBySlug.get(p.subject_slug) || {}).name_ar || p.subject_slug }))
      .filter((p) => now - Date.parse(p.at) < 60 * 864e5)
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 8)
      .map((p) => ({ id: 'paper-' + p.slug, title: p.label, body: p.subject, url: '/المواد/', published_at: p.at.slice(0, 10) }));
    fs.writeFileSync(path.join(process.cwd(), 'src/data/recent.json'), JSON.stringify(recent, null, 2) + '\n', 'utf8');
    console.log('[content] recent additions for the bell:', recent.length);
  }
  console.log(`[content] ${snapshot.subjects.length} subjects, ${snapshot.papers.length} papers, ${snapshot.chapters.length} chapters, ${snapshot.questions.length} questions`);
}

const main = async () => {
  // Egress is the resource that runs out first on the free plan, and a deploy used to pull the
  // whole bank every time. With a committed snapshot the build reads a file instead and the
  // database sees nothing; `npm run content:pull` refreshes the snapshot. The build prints the
  // snapshot's date, so a stale one is visible instead of silent.
  const wantSnapshot = process.env.CONTENT_FROM_SNAPSHOT === '1' || process.argv.includes('--from-snapshot');
  // `npm run publish` كان بيسحب في كل مرة، والبناء بقى بيقرا السنابشوت. عشان الأمر اللي
  // في لوحة Cloudflare مايفرقش بين build وpublish، --if-stale بيسحب **بس** لما السنابشوت
  // يكون مش موجود أو أقدم من ٢٤ ساعة؛ غير كده بيبني من السنابشوت زي build بالظبط.
  // السحب اليومي بيجدد built_at، فالمدة بتتجدد من نفسها.
  const STALE_HOURS = 24;
  const ifStale = process.argv.includes('--if-stale');
  // ⚠️ السحب التلقائي متوقف نهائيًا: سحب البنك كله (٥٦ ميجا) ولّع كوتة سوبابيز
  // (١٫٣ جيجا/يوم). من هنا ورايح `--if-stale` بيبني من السنابشوت زي `build`
  // بالظبط، ومبيسحبش أبدًا — السحب يدوي بأمر: npm run content:pull
  if (ifStale) {
    console.log('[content] auto-pull is DISABLED — building from the committed snapshot. To refresh it run: npm run content:pull');
  }
  let snapshotFresh = false;
  if (ifStale && fs.existsSync(SNAPSHOT_FILE)) {
    // --if-stale مبقاش بيسحب: بيعتبر السنابشوت صالح مهما كان عمره.
    snapshotFresh = true;
  }

  const preferSnapshot = (process.argv.includes('--prefer-snapshot') || snapshotFresh) && fs.existsSync(SNAPSHOT_FILE);
  if (wantSnapshot || preferSnapshot) {
    if (!fs.existsSync(SNAPSHOT_FILE)) {
      console.error('[content] a snapshot build was asked for but tools/content-snapshot.json is missing; run: npm run content:pull');
      process.exitCode = 1;
      return;
    }
    const saved = JSON.parse(fs.readFileSync(SNAPSHOT_FILE, 'utf8'));
    // حراسة العدد: الملف ده بقى هو مصدر البناء، فملف سليم الشكل وفاضي كان هينشر
    // موقع فاضي وبناء يطلع أخضر. الأرقام اللي تحت دي أقل من أي بنك حقيقي
    // (٩٤٨٨ سؤال و٢٧ مادة)، فأي هبوط تحتها معناه إن السنابشوت نفسه مش سليم.
    const bad = [];
    if (!saved || typeof saved !== 'object') {
      bad.push('the file is not a JSON object');
    } else {
      if (!saved.built_at) bad.push('built_at is missing');
      if (!Array.isArray(saved.questions) || saved.questions.length < 1000) {
        bad.push(`questions = ${Array.isArray(saved.questions) ? saved.questions.length : 'missing'} (needs 1000+)`);
      }
      if (!Array.isArray(saved.subjects) || saved.subjects.length < 5) {
        bad.push(`subjects = ${Array.isArray(saved.subjects) ? saved.subjects.length : 'missing'} (needs 5+)`);
      }
    }
    if (bad.length) {
      console.error(`[content] REFUSING TO BUILD: tools/content-snapshot.json is not a usable bank — ${bad.join('; ')}. Nothing was written. Run: npm run content:pull`);
      process.exitCode = 1;
      return;
    }
    ensureQids(saved.questions);
    updateManifest(saved.questions);
    // المعرّف بيتكتب جوه السنابشوت نفسه، فالصفحات بتقراه من غير ما تحسبه تاني.
    try {
      const tmpSnap = `${SNAPSHOT_FILE}.tmp`;
      fs.writeFileSync(tmpSnap, JSON.stringify(saved), 'utf8');
      fs.renameSync(tmpSnap, SNAPSHOT_FILE);
    } catch (e) {
      console.warn('[content] could not write qids back into the snapshot:', e.message);
    }
    writeOutputs(saved);
    const ageHours = (Date.now() - Date.parse(saved.built_at || 0)) / 36e5;
    const age = Number.isFinite(ageHours) ? Math.round(ageHours) : null;
    console.log(`[content] built from the committed snapshot of ${saved.built_at} (${age == null ? 'age unknown' : age + 'h old'}) — the database was not read`);
    // A committed snapshot is what keeps egress near zero, and it is also what makes a content
    // correction invisible until someone pulls. A build that runs on a day-old snapshot is
    // publishing yesterday's bank, so say it loudly instead of letting it pass as normal.
    if (age != null && ageHours > 24) {
      console.warn(`[content] WARNING: this snapshot is ${age} hours old. Content added to the database since ${saved.built_at} is NOT on the site. Run: npm run content:pull`);
    }
    return;
  }
  if (!URL_BASE || !KEY) {
    console.log('[content] no Supabase env vars, keeping the local question files');
    return;
  }
  // بالترتيب مش بالتوازي: الخمس جداول مع بعض بتحمّل القاعدة أكتر من طاقتها،
  // و`questions` كان بيرمي statement timeout (57014) والنشر بيقف.
  const subjects = await get('subjects', 'select=*&order=sort_order,id');
  const papers = await get('papers', 'select=*&order=id');
  const chaptersRaw = await get('chapters', 'select=*&order=id');
  const questionsRaw = await get('questions', 'select=*&order=id');
  // الدروس: العمود lesson_id كان في الداتابيز من الأول ومحدش كان بيقراه، فالصفحة
  // مكانت تعرف تعرض درس. بنجيب الجدول كله ونربطه في الذاكرة.
  const lessonsRaw = await get('lessons', 'select=*&order=id');

  const chaptersSorted = chaptersRaw.slice().sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  const questions = questionsRaw.slice().sort((a, b) => String(a.paper_id).localeCompare(String(b.paper_id)) || (a.question_no || 0) - (b.question_no || 0));
  // مادة مؤرشفة (is_active = false) مش بتوصل للطالب: بتتشال من السناب شوت نفسه
  // فمفيش صفحة ولا كارت ولا عدّاد بيشوفها. العمود لسه مش موجود في بعض البيئات،
  // وغيابه معناه «مفعّلة» مش «مقفولة».
  const inactiveSlugs = new Set(subjects.filter((s) => s.is_active === false).map((s) => s.slug));
  const subjById = new Map(subjects.map((s) => [s.id, s]));
  const paperById = new Map(papers.map((p) => [p.id, p]));
  const chapterById = new Map(chaptersSorted.map((c) => [c.id, c]));
  const lessonById = new Map((lessonsRaw || []).map((l) => [l.id, l]));

  // التكرار الحرفي (نفس النص ونفس الاختيارات) بيدّي نفس الهاش. بنديله لاحقة
  // -2 و -3 بترتيب ظهوره، عشان كل سؤال يبقى له معرّف واحد.
  const finalizeQids = (rows) => {
    const seen = new Map();
    for (const r of rows) {
      const base = r.qid;
      const n = (seen.get(base) || 0) + 1;
      seen.set(base, n);
      if (n > 1) r.qid = base + '-' + n;
    }
    return rows;
  };

  // حقول بنكتبها في السنابشوت من غير ما تروح القاعدة (هينتات، شروح إنجليزي،
  // نص بديل للصورة). السحب الكامل بيعيد بناء السنابشوت من القاعدة، فمن غير الدمج
  // ده أي `content:pull` بيمسح الشغل ده ويضيّعه. القاعدة هي اللي تكسب لو عندها
  // قيمة؛ السنابشوت بيمسك القيمة بس لو القاعدة رجّعت فاضي.
  const PRESERVE_IF_EMPTY = ['hint_ar', 'hint_en', 'solution_en', 'image_alt'];
  const prevQuestions = (() => {
    try {
      const prev = JSON.parse(fs.readFileSync(SNAPSHOT_FILE, 'utf8'));
      return new Map((prev.questions || []).map((x) => [x.external_id, x]));
    } catch (e) {
      return new Map();
    }
  })();
  const keepSnapshotOnlyFields = (row) => {
    const prev = prevQuestions.get(row.external_id);
    if (!prev) return row;
    for (const f of PRESERVE_IF_EMPTY) {
      const now = String(row[f] == null ? '' : row[f]).trim();
      const before = String(prev[f] == null ? '' : prev[f]).trim();
      if (!now && before) row[f] = prev[f];
    }
    return row;
  };

  const mapQuestions = (rows) => rows.map((q) => {
    const p = paperById.get(q.paper_id);
    const c = chapterById.get(q.chapter_id);
    const l = q.lesson_id ? lessonById.get(q.lesson_id) : null;
    // المادة من الورقة، مش من عمود السؤال: عمودين لنفس الحقيقة هيتعارضوا يوم،
    // والنقل النصّي (paper_id اتغيّر وsubject_id لأ) بيعرض ٣٠ صف تحت مادة غلط
    // من غير ما حد ياخد باله. الورقة هي المصدر، والسؤال fallback لو مالوش ورقة.
    const s = subjById.get(p ? p.subject_id : q.subject_id);
    // معرّف ثابت مبني على المحتوى، مش على الترتيب. الرقم بيتغيّر مع أي إدخال،
    // والهاش لأ — وده اللي بيخلي تقدم الطالب مايتزحزحش.
    const choicesKey = [q.choice_a, q.choice_b, q.choice_c, q.choice_d, q.choice_e]
      .map((x) => String(x || '')).join('|');
    const contentQid = qidOf(p ? p.slug : '', String(q.question_text || '') + '\u0001' + choicesKey);
    const row = {
      external_id: q.external_id || q.id,
      qid: q.qid || contentQid,
      subject_slug: s ? s.slug : '',
      paper_slug: p ? p.slug : '',
      chapter_number: c ? (c.number ?? c.sort_order ?? 0) : 0,
      chapter_name: c ? c.name_ar : '',
      question_no: q.question_no,
      marks: Number(q.marks || 0),
      // القطعة اللي السؤال بيقراها (أسئلة العربي). بتتنقل زي marks بالظبط،
      // وأول ما عمود passages.question_id يبقى موجود القيمة بتوصل من غير
      // أي خطوة زيادة. لحد ساعتها بتوصل فاضية وده مش خطأ.
      passage_id: q.passage_id || '',
      lesson: l ? { number: l.number, title: l.title } : null,
      type: q.type || 'mcq',
      question_text: q.question_text,
      choice_a: q.choice_a, choice_b: q.choice_b, choice_c: q.choice_c, choice_d: q.choice_d,
      choice_e: q.choice_e || '',
      correct_choice: q.correct_choice,
      solution_ar: q.solution_ar,
      solution_en: q.solution_en || '',
      hint_en: q.hint_en || '',
      hint_ar: q.hint_ar,
      final_answer: q.final_answer,
      key_terms: q.key_terms || [],
      image: q.image || '',
      image_alt: q.image_alt || '',
      // Held rows travel with the snapshot so the build can count them, and
      // the build drops them from the pages. Clearing a flag in the database
      // does NOT bring the row back by itself any more: the build reads the
      // committed snapshot, so the row only reappears after the flag is pulled
      // with `npm run content:pull` (or `npm run publish`).
      flagged: q.flagged === true || q.flagged === 'true',
      // has_dispute: العمود الجديد اللي بيقول «السؤال ده فيه خلاف» من غير نص
      // المراجعة الداخلي (الملاحظات اتنقلت لجدول question_notes مقفول).
      has_dispute: q.has_dispute === true || q.has_dispute === 'true',
      // نوت للطالب (اتنين صح / تصحيح اختيارات): بيتخزن في answer_provenance
      // بالشكل «note: …» عشان مايتلخبطش مع الـprovenance العادي.
      answer_provenance: q.answer_provenance || '',
    };
    return keepSnapshotOnlyFields(row);
  });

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
      // لغة تدريس المادة: العمود lang في القاعدة. لو لسه مش موجود (بيئة قديمة)
      // بنستنتجها من السلاج بنفس القاعدة اللي اتعملت بيها التعبئة.
      lang: s.lang === 'en' || s.lang === 'ar' ? s.lang : (/_en$/.test(String(s.slug)) ? 'en' : 'ar'),
    })),
    papers: papers.map((p) => {
      const s = subjById.get(p.subject_id);
      return {
        slug: p.slug,
        // وقت الإضافة — بيستخدمه جرس التنبيهات عشان يعرض آخر اللي اتضاف.
        created_at: p.created_at || '',
        subject_slug: s ? s.slug : '',
        label: p.label || p.slug,
        name_ar: p.name_ar || '',
        year: p.year ? String(p.year) : '',
        kind: p.kind || 'model',
        // ورقة وزارة حقيقية (العمود جديد في الداتابيز). غيابه = مش ورقة وزارة.
        is_official_paper: p.is_official_paper === true || p.is_official_paper === 'true' || p.is_official_paper === 1,
        url: p.url || '',
        // Where a paper's answers come from. Only 'ministry' is ever shown to a
        // reader; every other value renders as silence, which is the design.
        // What the database says, never a value we invent: writing 'unknown'
        // here made the grades agent fix the column after every build.
        marks_source: p.marks_source || '',
        mark_scheme: p.mark_scheme || '',
        // الدرجة الكلية المعلنة للورقة. صفحة الورقة بتقارنها بمجموع درجات
        // الأسئلة المرفوعة، ولو مش متساويين مش بتطبع درجة خالص — ورقة ناقصة
        // أسئلة بتطبع مجموع ناقص، والطالب بيقراه درجة الورقة.
        total_marks: p.total_marks ?? null,
        // لينك الورقة الأصلية (PDF) لما يكون مرفوع عندنا. فاضي = مفيش زرار.
        pdf_url: p.pdf_url || '',
      };
    }),
    chapters: chaptersSorted.map((c) => {
      const s = subjById.get(c.subject_id);
      return {
        subject_slug: s ? s.slug : '',
        number: c.number ?? c.sort_order ?? 0,
        name_ar: c.name_ar || '',
      };
    }),
    questions: ensureQids(mapQuestions(questions)),
  };

  // Counts, printed and checked. A fetch that quietly returns part of a table is
  // the failure that ends with a teacher finding a missing paper, so a mismatch
  // stops the build instead of publishing a short bank.
  const [dbQuestions, dbPapers, dbChapters] = await Promise.all([
    countRows('questions'), countRows('papers'), countRows('chapters'),
  ]);
  const report = [
    ['questions', snapshot.questions.length, dbQuestions],
    ['papers', snapshot.papers.length, dbPapers],
    ['chapters', snapshot.chapters.length, dbChapters],
    ['subjects', snapshot.subjects.length, null],
  ];
  for (const [name, got, db] of report) console.log(`[content] ${name}: fetched ${got}${db == null ? '' : `, database says ${db}`}`);
  // The API has served partial tables under load (1000, then 1200, of 1964) and
  // once reported a total of 0. Before failing the build, refetch the questions
  // once: a second clean read is cheap, a failed deploy is not.
  const questionsShort = dbQuestions != null && Math.abs(snapshot.questions.length - dbQuestions) > 5;
  if (questionsShort || snapshot.questions.length === 0) {
    console.log(`[content] questions came back short (${snapshot.questions.length} of ${dbQuestions ?? '?'}); refetching once`);
    const again = await get('questions', 'select=*&order=id');
    if (again.length > snapshot.questions.length) {
      const sorted = again.slice().sort((a, b) => String(a.paper_id).localeCompare(String(b.paper_id)) || (a.question_no || 0) - (b.question_no || 0));
      snapshot.questions = mapQuestions(sorted);
      console.log(`[content] refetch returned ${snapshot.questions.length} questions`);
    }
  }
  // الحجب لازم يوصل. لو السنيبشوت طلع صفر صف محجوب والداتابيز فيها محجوب،
  // يبقى العمود مش راجع من القراءة — وده عيب صامت بيخلي كل سؤال معطوب ظاهر
  // للطالب في اللينكات والـsitemap. نوقف البناء بدل ما ننشر ده.
  {
    const flaggedInSnap = snapshot.questions.filter((q) => q.flagged === true).length;
    const flaggedInDb = (questions || []).filter((q) => q.flagged === true || q.flagged === 'true').length;
    if (flaggedInSnap === 0 && flaggedInDb > 0) {
      const err = new Error(`flagged: the snapshot has 0 held rows but the database has ${flaggedInDb}. The flagged column did not come back from the read — refusing to publish every broken question as visible.`);
      err.fatal = true;
      throw err;
    }
    console.log(`[content] held rows: ${flaggedInSnap} in the snapshot, ${flaggedInDb} in the database`);
  }
  const short = (name, got, db, tol) => {
    if (db == null || Math.abs(got - db) <= tol) return;
    const err = new Error(`${name}: fetched ${got} but the database says ${db}. Refusing to publish a short bank.`);
    err.fatal = true;
    throw err;
  };
  short('questions', snapshot.questions.length, dbQuestions, 5);
  short('papers', snapshot.papers.length, dbPapers, 2);
  short('chapters', snapshot.chapters.length, dbChapters, 2);

  // A paper with no published question is not a paper the student can open:
  // three empty biology papers were sitting in the lists as dead links. This
  // runs AFTER the short() guards on purpose — filtering first made the paper
  // count disagree with the database and the guard refused to publish at all.
  // الأسئلة المرئية بس — الصف المحجوب (flagged) مش بيوصل لأي صفحة، فالورقة
  // اللي كل أسئلتها محجوبة كانت بتفضل في القوايم كلينك ميت بيوّدي على 404.
  const papersWithQuestions = new Set(
    questions
      .filter((q) => !(q.flagged === true || q.flagged === 'true' || q.flagged === 1 || q.flagged === '1'))
      .map((q) => (paperById.get(q.paper_id) || {}).slug)
      .filter(Boolean),
  );
  // ورقة من غير أسئلة بتتشال، إلا لو ليها لينك PDF: الورقة الأصلية لوحدها
  // فايدة للطالب (بيقراها من المصدر)، وده اللي بيطلبه الورق القديم.
  snapshot.papers = snapshot.papers.filter((p) => papersWithQuestions.has(p.slug) || (p.pdf_url && String(p.pdf_url).trim()));
  const prevCount = snapshotCount();
  if (prevCount > snapshot.questions.length) {
    // A short read keeps the last good snapshot. A table that genuinely lost
    // rows does not: the fetch and the database agree on the smaller number,
    // and the rows were deleted on purpose (the geology questions printed
    // inside the biology papers). Refusing that would pin the site to rows
    // nobody wants published any more.
    if (dbQuestions != null && snapshot.questions.length >= dbQuestions) {
      console.log(`[content] the table shrank: ${prevCount} rows in the snapshot, ${snapshot.questions.length} now, and the database agrees — accepting the smaller snapshot`);
    } else {
      console.log(`[content] fetch returned ${snapshot.questions.length} questions but the snapshot on disk has ${prevCount} — keeping the snapshot`);
      return;
    }
  }
  const expected = dbQuestions || snapshot.questions.length;
  if (snapshot.questions.length < expected * 0.9) {
    const err = new Error(`partial content: ${snapshot.questions.length} of ${expected} questions. Keeping the last good deploy.`);
    err.fatal = true;
    throw err;
  }

  // Content lives in the database. Questions written into src/data/content.js
  // drift away from it silently: they carry no flag, no held state, no source
  // line, and they double-serve rows that are already in the table. The build
  // stops if that array ever holds a question again.
  const contentSrc = fs.readFileSync(path.join(process.cwd(), 'src/data/content.js'), 'utf8');
  for (const arrayName of ['QUESTIONS_MANUAL', 'CHAPTERS_MANUAL']) {
    const at = contentSrc.indexOf(arrayName);
    if (at === -1) continue;
    const openAt = contentSrc.indexOf('[', contentSrc.indexOf('=', at));
    const braceAt = contentSrc.indexOf('{', contentSrc.indexOf('=', at));
    const nextBracket = contentSrc.slice(openAt + 1).trimStart()[0];
    const nextBrace = contentSrc.slice(braceAt + 1).trimStart()[0];
    const hasEntries = openAt !== -1 && (nextBracket === '{' || nextBrace === '"');
    if (hasEntries) {
      const err = new Error(`src/data/content.js still holds hand-written ${arrayName}. Content belongs in the database: import the rows and empty it.`);
      err.fatal = true;
      throw err;
    }
  }
  const manualAt = -1;
  if (manualAt !== -1) {
    const openAt = contentSrc.indexOf('[', manualAt);
    const nextChar = contentSrc.slice(openAt + 1).trimStart()[0];
    if (openAt !== -1 && nextChar === '{') {
      const err = new Error('src/data/content.js contains hand-written questions. Content belongs in the database: import the rows and empty the array.');
      err.fatal = true;
      throw err;
    }
  }

  // A chapter page with nothing in it is a visible defect and usually means the
  // read caught the table mid-write. Stop the deploy instead of shipping it.
  const publishedByChapter = new Map();
  for (const q of snapshot.questions) {
    if (q.flagged) continue;
    const key = `${q.subject_slug}|${q.chapter_number}`;
    publishedByChapter.set(key, (publishedByChapter.get(key) || 0) + 1);
  }
  const publishedBySubject = new Map();
  for (const q of snapshot.questions) if (!q.flagged) publishedBySubject.set(q.subject_slug, (publishedBySubject.get(q.subject_slug) || 0) + 1);

  // A subject whose questions are not linked to any chapter yet cannot produce
  // chapter pages, and it must not stop the whole site from shipping: one
  // subject with an unfinished data link is not a reason to hold back every
  // correction behind it. It is dropped from this build and named here, so it
  // is visible rather than silently half-published.
  // مادة مؤرشفة (is_active = false): بتتشال هي وكل ما يخصها من السناب شوت، فمفيش
  // صفحة ولا كارت ولا عدّاد بيشوفها. المحتوى نفسه بيفضل في القاعدة زي ما هو.
  if (inactiveSlugs.size) {
    snapshot.subjects = snapshot.subjects.filter((s) => !inactiveSlugs.has(s.slug));
    snapshot.papers = snapshot.papers.filter((p) => !inactiveSlugs.has(p.subject_slug));
    snapshot.chapters = snapshot.chapters.filter((c) => !inactiveSlugs.has(c.subject_slug));
    snapshot.questions = snapshot.questions.filter((q) => !inactiveSlugs.has(q.subject_slug));
    console.log(`[content] archived subject hidden: ${[...inactiveSlugs].join(', ')} (its content stays in the database)`);
  }

  const chapteredBySubject = new Set();
  for (const q of snapshot.questions) {
    if (!q.flagged && q.chapter_number !== null && q.chapter_number !== undefined && q.chapter_number !== '') chapteredBySubject.add(q.subject_slug);
  }
  const unchaptered = [...publishedBySubject.keys()].filter((sid) => !chapteredBySubject.has(sid));
  if (unchaptered.length) {
    const dropped = new Set(unchaptered);
    snapshot.questions = snapshot.questions.filter((q) => !dropped.has(q.subject_slug));
    snapshot.chapters = snapshot.chapters.filter((c) => !dropped.has(c.subject_slug));
    snapshot.papers = snapshot.papers.filter((p) => !dropped.has(p.subject_slug));
    snapshot.subjects = snapshot.subjects.filter((s) => !dropped.has(s.slug));
    for (const sid of unchaptered) publishedBySubject.delete(sid);
    console.log(`[content] SUBJECT SKIPPED, no question is linked to a chapter so it cannot be published yet: ${unchaptered.join(', ')} (its questions stay in the database)`);
  }

  // A republished paper that duplicates a ministry one splits the reader's choice and carries no
  // mark scheme of its own. Hidden here, never deleted: the rows stay in the database, the old
  // links keep resolving, and taking a slug off this list puts the paper back in the next build.
  const hiddenPapers = new Set([...HIDDEN_PAPERS,
    // أوراق تانية/مكررة: أسئلتها اتوزّعت على الأوراق الجديدة في نفس الأسبوع،
    // فإظهارها بيعرض نفس السؤال مرتين على الطالب. الصفوف تفضل في الداتابيز.
    // كل أسئلة كل ورقة موجودة نصًّا في الورقة الظاهرة اللي جنبها (اتأكد ٣١ ديسمبر ٢٠٢٦):
    //   phys-week-4-class-2 (٤) → phys-week-5-class-1
    //   phys-week-4-home-2  (٤) → phys-week-5-home-1
    //   phys-week-5-class-2 (٣) → phys-week-6-class-1
    //   phys-week-5-home-2  (٢) → phys-week-6-home-1
    'phys-week-4-class-2', 'phys-week-4-home-2',
    'phys-week-5-class-2', 'phys-week-5-home-2',
    // ── ١ يناير ٢٠٢٧: تدقيق الورق المكرر ────────────────────────────────
    // نسخ جزئية من أوراق كاملة شغالة، نفس النص. الحجب هنا مش حذف: الصفوف
    // وتقدم أي طالب عليها بيفضلوا في الداتابيز.
    //   arabic_2021_r1 → arabic_2021_first_session (30 من 76)
    //   arabic_2021_r2 → arabic_2021_second_session (32 من 87)
    //   arabic_2023_r2 → arabic_2023_second_session (23 من 80)
    //   geography_model_1_2026 / geography_model_2_2026: ناقصين أول سؤال فترقيمهم
    //     متزحزح؛ الكاملين geo_model1_2026 و geo_model2_2026.
    //   history_moe2023_first: نفس امتحان history_2023 (45 من 46).
    //   math_model1_2026 / math_model3_2026: نسخة رموز عادية؛ الـmoe بـKaTeX.
    // القايمة نفسها في src/lib/hidden-papers.js — مشتركة مع الـSSR.
    // نسخة معاد نشرها من ورقة وزارة، مالهاش مفتاح خاص بيها وبتقسّم اختيار الطالب.
    // 'physics_2023_first_session',  // اتفتحت ٣١ ديسمبر ٢٠٢٦ — ٤٦ سؤال مش موجودين في أي ورقة ظاهرة
    // ورقة فاضية تمامًا (صفر سؤال): صفحة بتفتح على لا شيء أسوأ من صفحة مش موجودة.
    // الصفوف تفضل في الداتابيز، وأول ما تتفزر يتشال اسمها من هنا.
    'geo_2026_first_session',  // ورقة فاضية — مفيش أسئلة (٠ صف في الداتابيز)
    // كيمياء ٢٠٢٣ دور أول: الورقة الظاهرة للطالب هي chem_2023_first_session
    // (٤٥ سؤال من ١–٤٦، ناقص رقم ٤٤ لأنه نسخة مكررة من رقم ١) — اتظبطت ٣١ ديسمبر ٢٠٢٦.
    // الاتنين دول نسخ تانية لنفس الامتحان (moe = ٢٢ صف ناقصة، _en = النسخة الإنجليزية)
    // فسيبنا واحد بس ظاهر عشان الطالب مايشوفش نفس الامتحان مرتين.
    // 'chem_2023_moe',  // اتفتحت ٣١ ديسمبر ٢٠٢٦ — ٢١ من ٢٢ كانوا محجوبين بلا سبب مسجل؛ واحد بس محجوب لسبب حقيقي
    // 'chem_2023_first_session_en',  // اتفتحت ٣١ ديسمبر ٢٠٢٦ — ٤٢ من ٤٣ ظاهر
    // كيمياء ٢٠٢٥: chem2025_model5_2025 كان محجوب كنسخة من chemistry_2025_model_3.
    // القياس ٣١ ديسمبر ٢٠٢٦: ١٢ سؤال منهم بس تشابههم ≥٠.٩ (دول اتحجبوا في الداتابيز)،
    // و٣٤ سؤال مالهمش نسخة ظاهرة — فالورقة اتفتحت تاني ومش محجوبة من هنا.
    // 'chem2025_model5_2025',
  ]);
  {
    const before = snapshot.papers.length;
    snapshot.papers = snapshot.papers.filter((p) => !hiddenPapers.has(p.slug));
    snapshot.questions = snapshot.questions.filter((q) => !hiddenPapers.has(q.paper_slug));
    if (before !== snapshot.papers.length) {
      console.log(`[content] paper hidden on purpose: ${[...hiddenPapers].join(', ')} (its questions stay in the database)`);
    }
  }

  // An empty chapter page is a visible defect (defect 7 from the first audit), so
  // it is never published. But it must not stop the site either: a chapter whose
  // questions are not linked yet is a data job in progress, and holding every
  // other correction behind it takes the whole site down for one unfinished
  // chapter. So the empty chapter is dropped from this build and named here.
  const emptyChapters = snapshot.chapters.filter((c) => (publishedBySubject.get(c.subject_slug) || 0) > 0 && !publishedByChapter.get(`${c.subject_slug}|${c.number}`));
  if (emptyChapters.length) {
    const gone = new Set(emptyChapters.map((c) => `${c.subject_slug}|${c.number}`));
    snapshot.chapters = snapshot.chapters.filter((c) => !gone.has(`${c.subject_slug}|${c.number}`));
    console.log(`[content] CHAPTER SKIPPED, no published question is linked to it so the page is not built: ${emptyChapters.slice(0, 10).map((c) => `${c.subject_slug}/${c.number} ${c.name_ar}`).join(', ')}${emptyChapters.length > 10 ? ` (+${emptyChapters.length - 10} more)` : ''}`);
  }

  // Reading while another writer is mid-migration produces half-merged pages.
  // Rather than refusing the deploy outright and leaving the site on an old
  // build indefinitely, wait for a quiet moment: poll for a stable read for up
  // to about ninety seconds, and only then give up loudly.
  const stableRead = async () => {
    for (let attempt = 1; attempt <= 6; attempt += 1) {
      const [q2, c2] = await Promise.all([countRows('questions'), countRows('chapters')]);
      const moved = (q2 != null && dbQuestions != null && q2 !== dbQuestions) || (c2 != null && dbChapters != null && c2 !== dbChapters);
      if (!moved) return { ok: true, attempt };
      console.log(`[content] the table moved while reading it (questions ${dbQuestions} then ${q2}, chapters ${dbChapters} then ${c2}) — waiting for it to settle, attempt ${attempt} of 6`);
      await new Promise((r) => setTimeout(r, 15000));
    }
    return { ok: false };
  };
  const stable = await stableRead();
  if (!stable.ok) {
    const err = new Error('the table kept changing for ninety seconds, so this read cannot be trusted. Rebuild once the writes stop.');
    err.fatal = true;
    throw err;
  }

  // A published row whose figure file is not on disk yet is a normal, expected
  // state: the crop has not been cut. It must not stop a deploy, because one
  // uncut drawing would hold every other question off the site. So the row
  // stays published and loses its image field, and every build prints what it
  // dropped so a crop that has been missing for days still gets noticed.
  // What is NOT expected is a figure that exists and is broken: a zero-byte
  // file is a failed write, not a pending crop, and it still fails the build.
  const figureDir = path.join(process.cwd(), 'public/figures');
  const figuresOnDisk = fs.existsSync(figureDir) ? fs.readdirSync(figureDir).length : 0;
  // One direction only: does every filename the map names exist on disk? That
  // is the check that catches a map binding a paper's rows to drawings nobody
  // holds, which no other count shows. The reverse question (a figure named by
  // nothing) has legitimate answers, because rows not yet wired name nothing,
  // so it would produce a list nobody could act on.
  //
  // The map's `state` column is a claim about the row, not about the file:
  //   cut     the file exists and the row points at it
  //   pending the row is published and the figure is still to be cut  -> the count
  //   never   the row is published and no figure will ever be cut     -> not a fault
  // A `cut` entry whose file is absent is a broken promise, not pending work,
  // and it is reported separately so it can never hide inside the pending list.
  const mapDir = path.join(process.cwd(), 'tools/figure-maps');
  const mapNamed = new Set();
  const neverFigures = new Set();
  let mapCount = 0;
  const pending = [];
  const cutButAbsent = [];
  let neverCount = 0;
  if (fs.existsSync(mapDir)) {
    for (const f of fs.readdirSync(mapDir).filter((f) => f.endsWith('.csv'))) {
      mapCount += 1;
      const lines = fs.readFileSync(path.join(mapDir, f), 'utf8').split('\n');
      const head = (lines[0] || '').split(',').map((c) => c.trim());
      const stateAt = head.indexOf('state');
      for (const line of lines.slice(1)) {
        if (!line.trim()) continue;
        const cells = line.split(',');
        const name = (cells[1] || '').trim();
        if (!name) continue;
        const state = stateAt >= 0 ? (cells[stateAt] || '').trim() : '';
        mapNamed.add(name);
        const onDisk = fs.existsSync(path.join(figureDir, name));
        if (state === 'never') {
          neverCount += 1;
          neverFigures.add(name);
          if (onDisk) console.log(`[content] figure maps: ${name} is marked never but a file with that name is on disk`);
          continue;
        }
        if (onDisk) continue;
        if (state === 'pending') pending.push(name);
        else cutButAbsent.push(`${name} (${f}${state ? `, state ${state}` : ', no state column'})`);
      }
    }
  }
  console.log(`[content] figure maps: ${mapCount} maps naming ${mapNamed.size} files — ${pending.length} pending (still to be cut), ${neverCount} never, ${cutButAbsent.length} cut but absent`);
  if (pending.length) console.log(`[content] figure maps PENDING: ${pending.join(', ')}`);
  if (cutButAbsent.length) {
    // A map claiming a file is cut when it is not is a promise the repo cannot
    // keep. That is not a number to report and live with: the build stops.
    const err = new Error(`the figure maps mark ${cutButAbsent.length} figures as cut but no such file is on disk: ${cutButAbsent.join(', ')}`);
    err.fatal = true;
    throw err;
  }

  // The pair the whole afternoon kept needing: how many image paths in the table
  // resolve to a file, and how many do not. One number rising while the other
  // falls is a figure that arrived; both flat is a figure that did not.
  const allImageRows = snapshot.questions.filter((q) => q.image);
  const resolveMissing = allImageRows.filter((q) => !fs.existsSync(path.join(process.cwd(), 'public', q.image.replace(/^\//, ''))));
  console.log(`[content] image paths in the table: ${allImageRows.length - resolveMissing.length} resolve to a file, ${resolveMissing.length} do not (published and held together)`);
  const dropped = [];
  const broken = [];
  let neverRows = 0;
  for (const q of snapshot.questions) {
    if (q.flagged || !q.image || /^https?:/i.test(q.image)) continue;
    const file = path.join(process.cwd(), 'public', q.image.replace(/^\//, ''));
    let size = null;
    try {
      size = fs.statSync(file).size;
    } catch (e) {
      size = null;
    }
    if (size === null) {
      if (neverFigures.has(q.image.split('/').pop())) {
        // The map says no figure will ever exist for this row, so the row is
        // published without one by decision. It is not a missing figure.
        q.image = '';
        q.image_alt = '';
        neverRows += 1;
        continue;
      }
      dropped.push({ where: `${q.paper_slug} Q${q.question_no}`, img: q.image });
      q.image = '';
      q.image_alt = '';
      continue;
    }
    if (size === 0) broken.push({ where: `${q.paper_slug} Q${q.question_no}`, img: q.image });
  }
  // WebP is what the site serves: a PNG of the same drawing is ten times the
  // bytes for the same pixels, and a student on a weak phone pays it on every
  // visit. A non-WebP file used to stop the whole build — one stray PNG from
  // any agent and 1800 figures never shipped. Now it is converted here, the
  // row is re-pointed at the .webp, and the build carries on. A file that will
  // not convert is served as it is with a warning: one bad file is not worth
  // stopping the site.
  const nonWebp = fs.existsSync(figureDir)
    ? fs.readdirSync(figureDir).filter((f) => /\.(png|jpe?g|gif|tiff?|bmp)$/i.test(f))
    : [];
  if (nonWebp.length) {
    let sharp = null;
    try { sharp = (await import('sharp')).default; } catch { sharp = null; }
    const converted = [];
    const failed = [];
    for (const f of nonWebp) {
      const src = path.join(figureDir, f);
      const out = path.join(figureDir, f.replace(/\.[^.]+$/, '.webp'));
      try {
        // اتحوّل قبل كده والـwebp أحدث من الأصل؟ منعيدش التحويل. تحويل ٣٦٥ صورة
        // في كل سحب كان بياخد دقيقتين من غير أي فايدة.
        if (fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(src).mtimeMs) {
          const fromCached = `/figures/${f}`;
          const toCached = `/figures/${path.basename(out)}`;
          for (const q of snapshot.questions) if (q.image === fromCached) q.image = toCached;
          continue;
        }
        if (!sharp) throw new Error('sharp unavailable');
        let pipe = sharp(src, { failOn: 'none' });
        const meta = await pipe.metadata();
        if (meta.width && meta.width > 1400) pipe = pipe.resize({ width: 1400 });
        await pipe.webp({ quality: 88 }).toFile(out);
        const from = `/figures/${f}`;
        const to = `/figures/${path.basename(out)}`;
        for (const q of snapshot.questions) if (q.image === from) q.image = to;
        converted.push(f);
      } catch (e) {
        failed.push(`${f} (${e.message})`);
      }
    }
    if (converted.length) {
      console.log(`[content] figures CONVERTED to webp during the build: ${converted.length} — commit the .webp and delete the source file: ${converted.slice(0, 10).join(', ')}${converted.length > 10 ? ` (+${converted.length - 10} more)` : ''}`);
    }
    if (failed.length) {
      console.log(`[content] figures NOT converted, served as they are: ${failed.slice(0, 5).join('; ')}${failed.length > 5 ? ` (+${failed.length - 5} more)` : ''}`);
    }
  }
  const figureRows = snapshot.questions.filter((q) => !q.flagged && q.image);
  const shortShapes = fs.existsSync(figureDir)
    ? fs.readdirSync(figureDir).filter((f) => f.endsWith('.webp')).filter((f) => {
        const d = webpSize(path.join(figureDir, f));
        return d && d.h < 80;
      })
    : [];
  console.log(`[content] figures: ${figuresOnDisk} files on disk, ${figureRows.length} published rows carry one, ${dropped.length} missing`);
  // One line, always, no list: a jump in this number is what matters. Wide
  // drawings and chemistry option tables are normal and stay out of the log.
  console.log(`[content] figures: ${shortShapes.length} files are under 80px tall — worth a look, not a failure`);
  // Weight, not just existence: a student on a weak phone pays for every byte,
  // and a 266K drawing of a page is the difference between a fast page and a
  // slow one. 150K is the budget; nothing fails, the line names what is over.
  const BUDGET = 150 * 1024;
  const heavy = figureRows
    .map((q) => {
      const file = path.join(process.cwd(), 'public', q.image.replace(/^\//, ''));
      let size = 0;
      try { size = fs.statSync(file).size; } catch (e) { size = 0; }
      return { where: `${q.paper_slug} Q${q.question_no}`, img: q.image, size };
    })
    .filter((h) => h.size > BUDGET)
    .sort((a, b) => b.size - a.size);
  console.log(`[content] figures: ${heavy.length} of ${figureRows.length} published figures are over ${Math.round(BUDGET / 1024)}K${heavy.length ? ' — ' + heavy.slice(0, 12).map((h) => `${h.where} ${Math.round(h.size / 1024)}K`).join(', ') + (heavy.length > 12 ? ` (+${heavy.length - 12} more)` : '') : ''}`);
  if (dropped.length) {
    // Named every build on purpose: a row that has waited a week for its crop
    // is a forgotten crop, and the only way that gets caught is by being read.
    console.log(`[content] figures MISSING, row published without its image: ${dropped.map((d) => `${d.where} (${d.img})`).join(', ')}`);
  }
  if (broken.length) {
    const err = new Error(`${broken.length} published questions point at a figure file that exists but is empty (zero bytes), which is a failed write, not a pending crop: ${broken.map((b) => `${b.where} (${b.img})`).join(', ')}`);
    err.fatal = true;
    throw err;
  }

  // A figure's filename never changes when its crop is re-cut, so the browser
  // and the edge keep handing out the old pixels — the file on disk is new and
  // the page still shows yesterday's cut. Stamp the content hash into the URL:
  // a new crop is a new URL, and the old URL can stay cached forever.
  const crypto = await import('node:crypto');
  for (const q of snapshot.questions) {
    if (!q.image || !q.image.startsWith('/figures/')) continue;
    const file = path.join(process.cwd(), 'public', q.image.replace(/^\//, ''));
    try {
      const hash = crypto.createHash('md5').update(fs.readFileSync(file)).digest('hex').slice(0, 10);
      q.image = `${q.image}?v=${hash}`;
    } catch (e) { /* unversioned beats a failed build */ }
  }

  // ---- نسب الطلاب ----
  // من RPC مجمّعة (security definer) بترجع أعداد بس: question_id, total,
  // first_correct, choices. جدول attempts نفسه مقفول عن anon، والبناء بياخد
  // الأرقام المجمّعة مرة واحدة — مش count() على كل سؤال وقت الفتح.
  const uuidToExt = new Map(questionsRaw.map((q) => [String(q.id), q.external_id]).filter((x) => x[0] && x[1]));
  const LETTERS = { a: 0, b: 1, c: 2, d: 3, e: 4 };
  let statRows = [];
  try {
    const res = await fetch(`${URL_BASE.replace(/\/$/, '')}/rest/v1/rpc/question_stats`, {
      method: 'POST',
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
      body: '{}',
    });
    if (!res.ok) throw new Error(`question_stats: ${res.status} ${(await res.text()).slice(0, 120)}`);
    statRows = await res.json();
  } catch (e) {
    console.warn(`[content] stats skipped: ${String((e && e.message) || e).slice(0, 160)}`);
  }
  const byQ = new Map();
  for (const row of Array.isArray(statRows) ? statRows : []) {
    const ext = uuidToExt.get(String(row.question_id || ''));
    if (!ext) continue;
    const ch = [0, 0, 0, 0, 0];
    for (const [k, v] of Object.entries(row.choices || {})) {
      const ci = LETTERS[String(k).trim().toLowerCase()];
      if (ci !== undefined) ch[ci] = Number(v) || 0;
    }
    byQ.set(ext, { n: Number(row.total) || 0, ok: Number(row.first_correct) || 0, ch });
  }
  snapshot.stats = Object.fromEntries(byQ);
  console.log(`[content] stats: ${byQ.size} questions with answers (${statRows.length} rows from question_stats)`);

  writeOutputs(snapshot);
  // كتابة ذرية: لو البناء (أو الجهاز) وقع في نص الكتابة، ملف نص-نص بيبقى سنابشوت
  // بايظ والبناء الجاي يقراه. tmp في نفس الفولدر + rename = إما القديم أو الجديد.
  const tmpFile = `${SNAPSHOT_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(snapshot), 'utf8');
  fs.renameSync(tmpFile, SNAPSHOT_FILE);
  console.log('[content] snapshot saved for cached builds: tools/content-snapshot.json');

  updateManifest(snapshot.questions);
  // مواد موجودة في القاعدة ومش موجودة في خريطة الكتالوج (tracks.js) = مواد
  // بتتحمّل ومش بتظهر للطالب، ومحدش بيعرف. بنقولها بصوت عالي في كل بناء.
  try {
    const tracks = fs.readFileSync(new URL('../src/lib/tracks.js', import.meta.url), 'utf8');
    const mapped = new Set();
    for (const m of tracks.matchAll(/S\('([^']+)',\s*'([^']*)',\s*'?([^',)]*)'?/g)) {
      if (m[2]) mapped.add(m[2]);
      if (m[3]) mapped.add(m[3]);
    }
    const qBySlug = new Map();
    for (const q of snapshot.questions) qBySlug.set(q.subject_slug, (qBySlug.get(q.subject_slug) || 0) + 1);
    const missing = snapshot.subjects
      .filter((s) => !mapped.has(s.slug) && qBySlug.get(s.slug))
      .map((s) => `${s.slug} (${qBySlug.get(s.slug)} سؤال)`);
    if (missing.length) {
      console.warn('\n[content] ⚠️  مواد في القاعدة ومش في src/lib/tracks.js — مش هتظهر للطالب:');
      for (const m of missing.sort()) console.warn(`[content]    - ${m}`);
      console.warn('[content]    الحل: ضيف سطر S(...) للمادة في tracks.js.\n');
    }
  } catch (e) {
    console.warn('[content] unmapped-subject check skipped:', e && e.message);
  }
};

main().catch((e) => {
  // معانا مفاتيح القاعدة؟ يبقى أي فشل في السحب معناه إن الصفحات هتتبني على
  // سناب شوت قديم — وده أسوأ من بناء فاشل: الموقع بيفضل يقول أرقام غلط
  // والطالب مش عارف. البناء بيقف، واللي بيشغّله بيشوف السبب.
  const hasDb = Boolean(URL_BASE && KEY);
  if ((e && e.fatal) || hasDb) {
    console.error('[content] FATAL: تعذّر سحب المحتوى من القاعدة، والبناء بيقف بدل ما ينشر سناب شوت قديم:', e && e.message);
    process.exitCode = 1;
    return;
  }
  // من غير مفاتيح (بناء محلي/جهاز مفيهوش القاعدة): نكمّل بملفات الأسئلة.
  console.error('[content] no database keys, building from the local question files:', e && e.message);
  process.exitCode = 0;
});
