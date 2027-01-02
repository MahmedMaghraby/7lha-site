import { hintPair, isEnglishSubject } from '../lib/hint.js';
// Subjects built from the question files.
//
// Every JSON file in ./questions/ is one paper, or one bank of past-paper
// questions when its rows carry more than one paper name. Drop a new file in
// that folder, rebuild, and its questions show up under their subject — no
// other file needs editing.
//
// Row fields: subject, chapter, paper, question_no, type, question_text,
// choice_a..d, correct_choice, solution_ar, hint_ar, final_answer, flagged,
// flag_reason, marks, passage_id.
//
// Rows with flagged = true / "1" are left out of the site: the collector
// marked them as uncertain, and a study site must not teach a doubtful answer.
// Fix a row and clear its flag to bring it back.

// السنابشوت بيتقرا من ملف JSON بـfs، مش بـimport.
// السبب: لما يكون موديول، أي حزمة بتلمس المحتوى بتشيل الـ٢٥ ميجا جواها — وده
// كان بيموّت بناء الـWorker (الـadapter بيدخّل كل صفحة في حزمة السيرفر) وكان
// هيدخّل الأسئلة كلها في الـWorker وهي مش محتاجاها.
import fs from 'node:fs';
import path from 'node:path';
const SNAPSHOT = (() => {
  const file = path.join(process.cwd(), 'tools', 'content-snapshot.json');
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    return null;
  }
})();

// نسب الطلاب اللي البناء بيحسبها مرة واحدة (n = محاولات، ok = صح من أول مرة،
// ch = عدّ كل اختيار). فاضية لو القراءة ممنوعة أو لسه مفيش محاولات كفاية.
const SNAP_STATS = (SNAPSHOT && SNAPSHOT.stats) || {};

// الملفات القديمة اليدوية في questions/. كان ده import.meta.glob بتاع Vite،
// وده كان بيمنع أي سكربت node عادي (زي tools/gen-meta.mjs) إنه يقرا المحتوى.
// المجلد فاضي دلوقتي والبناء كله من السنابشوت، بس السلوك القديم متساب زي ما هو:
// أي ملف JSON ينزل هناك بيتقرا.
const FILES = (() => {
  const dir = path.join(process.cwd(), 'src', 'data', 'questions');
  const out = {};
  try {
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
      out['./questions/' + f] = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    }
  } catch (e) { /* مفيش مجلد = مفيش ملفات يدوية */ }
  return out;
})();

const ANSWER_LETTERS = {
  'أ': 0, 'ا': 0, 'a': 0, 'A': 0, '1': 0, '١': 0,
  'ب': 1, 'b': 1, 'B': 1, '2': 1, '٢': 1,
  'ج': 2, 'c': 2, 'C': 2, '3': 2, '٣': 2,
  'د': 3, 'd': 3, 'D': 3, '4': 3, '٤': 3,
  'هـ': 4, 'ه': 4, 'e': 4, 'E': 4, '5': 4, '٥': 4,
};
export const answerIndex = (v) => {
  const t = String(v ?? '').trim();
  if (t in ANSWER_LETTERS) return ANSWER_LETTERS[t];
  return -1;
};

const LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ'];
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const toAr = (v) => String(v).replace(/[0-9]/g, (d) => AR_DIGITS[+d]);

// The content pass writes either the Arabic name or the id itself. Both work.
const SUBJECTS_BY_NAME = {
  'الأحياء': 'biology',
  'الكيمياء': 'chemistry',
  'الفيزياء': 'physics',
  'التاريخ': 'history',
  'الرياضيات': 'math',
  'الرياضيات التطبيقية': 'applied-math',
  'Applied Mathematics': 'applied-math_en',
  'الإحصاء': 'statistics',
  'الجيولوجيا': 'geology',
  'الجغرافيا': 'geography',
  biology: 'biology', chemistry: 'chemistry', physics: 'physics', history: 'history',
  math: 'math', statistics: 'statistics', geology: 'geology',
  geography: 'geography',
  biology_en: 'biology_en', chemistry_en: 'chemistry_en', physics_en: 'physics_en', math_en: 'math_en',
  'applied-math': 'applied-math', 'applied-math_en': 'applied-math_en',
};

const SUBJECT_META = {
  'applied-math': {
    name: 'الرياضيات التطبيقية', stream: 'science', unitName: 'باب', unitPlural: 'أبواب',
    title: 'الرياضيات التطبيقية — الصف الثالث الثانوي (علمي)', bookTitle: 'كتاب الوزارة — الرياضيات التطبيقية', bookUrl: '',
  },
  'applied-math_en': {
    name: 'Applied Mathematics', stream: 'science', unitName: 'Chapter', unitPlural: 'Chapters',
    title: 'Applied Mathematics — 3rd secondary (English medium)', bookTitle: 'Ministry book — Applied Mathematics', bookUrl: '',
  },
  biology_en: {
    name: 'Biology', stream: 'science', unitName: 'Chapter', unitPlural: 'Chapters',
    title: 'Biology — 3rd secondary (English medium)', bookTitle: 'Ministry book — Biology', bookUrl: '',
  },
  chemistry_en: {
    name: 'Chemistry', stream: 'science', unitName: 'Chapter', unitPlural: 'Chapters',
    title: 'Chemistry — 3rd secondary (English medium)', bookTitle: 'Ministry book — Chemistry', bookUrl: '',
  },
  physics_en: {
    name: 'Physics', stream: 'science', unitName: 'Chapter', unitPlural: 'Chapters',
    title: 'Physics — 3rd secondary (English medium)', bookTitle: 'Ministry book — Physics', bookUrl: '',
  },
  math_en: {
    name: 'Math', stream: 'science', unitName: 'Chapter', unitPlural: 'Chapters',
    title: 'Math — 3rd secondary (English medium)', bookTitle: 'Ministry book — Math', bookUrl: '',
  },
  arabic: {
    name: 'اللغة العربية', stream: 'arts', unitName: 'باب', unitPlural: 'أبواب',
    title: 'اللغة العربية — الصف الثالث الثانوي', bookTitle: 'كتاب الوزارة — اللغة العربية', bookUrl: '',
  },
  geography: {
    name: 'الجغرافيا', stream: 'arts', unitName: 'وحدة', unitPlural: 'وحدات',
    title: 'الجغرافيا — الصف الثالث الثانوي (أدبي)', bookTitle: 'كتاب الوزارة — الجغرافيا', bookUrl: '',
  },
  geology: {
    name: 'الجيولوجيا', stream: 'science', unitName: 'باب', unitPlural: 'أبواب',
    title: 'الجيولوجيا — الصف الثالث الثانوي (علمي)', bookTitle: 'كتاب الوزارة — الجيولوجيا', bookUrl: '',
  },
  statistics: {
    name: 'الإحصاء', stream: 'arts', unitName: 'باب', unitPlural: 'أبواب',
    title: 'الإحصاء — الصف الثالث الثانوي (أدبي)', bookTitle: 'كتاب الوزارة — الإحصاء', bookUrl: '',
  },
  math: {
    name: 'الرياضيات البحتة', stream: 'science', unitName: 'باب', unitPlural: 'أبواب',
    title: 'الرياضيات — الصف الثالث الثانوي (علمي)', bookTitle: 'كتاب الوزارة — الرياضيات', bookUrl: '',
  },
  biology: {
    name: 'الأحياء',
    stream: 'science',
    unitName: 'فصل',
    unitPlural: 'فصول',
    title: 'الأحياء — الصف الثالث الثانوي (علمي)',
    bookTitle: 'كتاب الوزارة — الأحياء للصف الثالث الثانوي',
    bookUrl: '',
  },
  chemistry: {
    name: 'الكيمياء',
    stream: 'science',
    unitName: 'باب',
    unitPlural: 'أبواب',
    title: 'الكيمياء — الصف الثالث الثانوي (علمي)',
    bookTitle: 'كتاب الوزارة — الكيمياء للصف الثالث الثانوي',
    bookUrl: 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Secondry/Secondry3/Term1/StudentBook/Chemistry_Arabic_Sec3.pdf',
  },
};

// Official paper PDFs, checked page by page against the extracted questions.
const PAPER_PDF = {
  'history_all-1': 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/History_3_Secondary_1.pdf',
  'history_all-4': 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/History_3_Secondary_2.pdf',
  'physics-batch1': 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Physics_AR_3_Secondary_1.pdf',
  'physics-batch2': 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Physics_AR_3_Secondary_1.pdf',
  'physics-batch3': 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Physics_AR_3_Secondary_1.pdf',
  'physics-batch4': 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Physics_AR_3_Secondary_2.pdf',
  'physics-batch5': 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Physics_AR_3_Secondary_2.pdf',
  'physics-batch6': 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Physics_AR_3_Secondary_2.pdf',
  bio_model1_2026: 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Biology_AR_3_Secondary_1.pdf',
  bio_model2_2026: 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Biology_AR_3_Secondary_2.pdf',
  chem_model1_2026: 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Chemistry_AR_3_Secondary_1.pdf',
  chem_model2_2026: 'https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Chemistry_AR_3_Secondary_2.pdf',
};

const ORDINAL_WORDS = {
  'الأول': 1, 'الاول': 1, 'الثاني': 2, 'الثانى': 2, 'الثالث': 3, 'الرابع': 4,
  'الخامس': 5, 'السادس': 6, 'السابع': 7, 'الثامن': 8, 'التاسع': 9, 'العاشر': 10,
};
const ORDINAL_SHORT = {
  1: 'أول', 2: 'ثانٍ', 3: 'ثالث', 4: 'رابع', 5: 'خامس',
  6: 'سادس', 7: 'سابع', 8: 'ثامن', 9: 'تاسع', 10: 'عاشر',
};
const ordinalWord = (text) => {
  for (const word of Object.keys(ORDINAL_WORDS)) if (String(text).includes(word)) return word;
  return '';
};
const ordinalOf = (text) => ORDINAL_WORDS[ordinalWord(text)] || null;
const yearOf = (text, fallback) => {
  const m = String(text).match(/(20\d\d)/);
  return toAr(m ? m[1] : fallback);
};
// A question that says "الشكل المقابل" but carries no image needs a pointer to
// the original paper.
const FIGURE = /الشكل|المقابل|الرسم|قطاع|منظر|المخطط/;

const fileBase = (path) => path.replace(/^.*\//, '').replace(/\.json$/, '');

// A solution is stored as one text field. Where the collector numbered its
// parts, those parts are the steps; otherwise the whole text is one step.
// الشرح بيتقسم خطوات: كل خطوة في سطر. النص نفسه ما بيتغيرش خالص — بنقطعه
// بس. الأول على السطور اللي جاية من المصدر، ولو الشرح كتلة واحدة بنقطعه عند
// نهاية الجملة (نقطة/علامة استفهام/فاصلة منقوطة)، والجملة اللي أغلبها معادلة
// بتقف لوحدها عشان تبان.
export { splitSteps } from '../lib/steps.js';
import { splitSteps } from '../lib/steps.js';

const sortKey = (ord, isBank) => (isBank ? 90 : ord || 50);

// A paper's own name is what a student should read. Anything about the mirror it
// came from, or the capture date, stays in `provenance` and shows as one badge.
export const badgeOf = (label) => {
  const t = String(label || '');
  const mirror = t.match(/مرآة\s*([a-z0-9.-]+\.[a-z]{2,})/i);
  if (mirror) return `مرآة ${mirror[1]}`;
  if (/إعادة نشر/.test(t)) return 'نسخة إعادة نشر';
  if (/غير موثّق|غير رسمي/.test(t)) return 'نسخة غير رسمية';
  return '';
};

export function buildAuto() {
  const papers = {};
  const subjectInfo = {};
  const chapters = {};
  const questions = [];
  const order = {}; // sid -> [{ pid, key }]
  const chapterIds = {}; // sid -> Map(label -> { id, name })
  const usedIds = {}; // sid -> Set(id)

  for (const [path, rows] of Object.entries(FILES)) {
    if (!Array.isArray(rows) || rows.length === 0) continue;
    const pid = fileBase(path);
    const sid = SUBJECTS_BY_NAME[String(rows[0].subject).trim()];
    if (!sid) continue;
    const meta = SUBJECT_META[sid];
    if (!meta) continue;

    const labels = [...new Set(rows.map((r) => String(r.paper || '').trim()))].filter(Boolean);
    const isBank = labels.length > 1;
    const raw = labels[0] || '';
    const slugLabel = /^[a-z0-9._-]+$/i.test(raw); // bio-en-1 style
    const explicit = String(rows[0].paper_label || '').trim();
    const year = yearOf(isBank ? pid : raw, isBank ? '٢٠٢٥' : '٢٠٢٦');
    const word = isBank || slugLabel ? '' : ordinalWord(raw);
    const ord = isBank || slugLabel ? null : ordinalOf(raw);

    papers[pid] = {
      id: pid,
      year,
      subject: sid,
      provenance: raw,
      badge: badgeOf(raw),
      label: explicit || (isBank ? `بنك ${year}` : slugLabel ? raw : `استرشادي ${ORDINAL_SHORT[ord] || word} ${year}`.trim()),
      short: explicit || (isBank ? `${meta.name} — بنك ${year}` : slugLabel ? `${meta.name} — ${raw}` : `${meta.name} — استرشادي ${ORDINAL_SHORT[ord] || word}`),
      full: isBank
        ? `بنك أسئلة ${year} — دور أول وثانٍ ونماذج تجريبية`
        : slugLabel ? `${meta.name} — ${raw}` : `النموذج الاسترشادي ${word} — ${meta.name} — ${year}`,
      url: PAPER_PDF[pid] || '',
      kind: isBank ? 'bank' : 'model',
    };
    (order[sid] = order[sid] || []).push({ pid, key: sortKey(ord, isBank) });

    if (!chapterIds[sid]) { chapterIds[sid] = new Map(); usedIds[sid] = new Set(); }
    const map = chapterIds[sid];
    const used = usedIds[sid];

    for (const r of rows) {
      const flag = String(r.flagged ?? '').trim().toLowerCase();
      if (flag === '1' || flag === 'true') continue;

      const rawType = String(r.type || '').trim();
      const type = (rawType === 'essay' || rawType === 'short_answer' || rawType === 'short') ? 'essay' : 'mcq';
      const rawChoices = ['choice_a', 'choice_b', 'choice_c', 'choice_d', 'choice_e']
        .map((k) => String(r[k] ?? '').trim());
      while (rawChoices.length && !rawChoices[rawChoices.length - 1]) rawChoices.pop();
      const choices = type === 'mcq' ? rawChoices : null;
      const rawAnswer = type === 'mcq' ? answerIndex(r.correct_choice) : null;
      // اختيار فاضي = سؤال مكسور، بيتشال. لكن سؤال اختيار من متعدد **مفيهوش
      // مفتاح منشور** بيفضل ظاهر كتدريب من غير تصحيح — كان بيتشال، فأي ورقة
      // مفتاحها مش منشور كانت بتختفي من الموقع بدل ما تظهر بلا تصحيح.
      if (type === 'mcq' && choices.some((c) => !c)) continue;
      const answer = type === 'mcq' && rawAnswer < 0 ? null : rawAnswer;

      const chapterIsNumber = typeof r.chapter === 'number' || /^\d+$/.test(String(r.chapter || '').trim());
      const rawChapter = chapterIsNumber
        ? `#${String(r.chapter).trim()}`
        : String(r.chapter || '').trim();
      if (!map.has(rawChapter)) {
        const n = chapterIsNumber ? Number(String(r.chapter).trim()) : ordinalOf(rawChapter);
        let id = n || map.size + 1;
        while (used.has(id)) id += 1;
        used.add(id);
        const given = String(r.chapter_label || '').trim();
        const name = given || (chapterIsNumber
          ? `${meta.unitName} ${id}`
          : rawChapter.includes(':') ? rawChapter.split(':').slice(1).join(':').trim() : rawChapter);
        map.set(rawChapter, { id, name });
      }
      const ch = map.get(rawChapter).id;

      const qid = `${pid}-${r.question_no}`;
      const image = String(r.image || '').trim();

      questions.push({
        id: qid,
        subject: sid,
        lang: 'ar',
        ch,
        paper: pid,
        qno: Number(r.question_no),
        marks: Number(r.marks || 0),
        passageId: String(r.passage_id || ''),
        type,
        text: String(r.question_text || '').trim(),
        choices,
        answer,
        steps: splitSteps(r.solution_ar),
        final: String(r.final_answer || '').trim(),
        ...hintPair(r, isEnglishSubject(sid)),
        solutionEn: String(r.solution_en || '').trim(),
        lesson: r.lesson || null,
        keyTerms: Array.isArray(r.key_terms)
          ? r.key_terms.map((x) => String(x).trim()).filter(Boolean)
          : String(r.key_terms || '').split(/[،,؛;]/).map((x) => x.trim()).filter(Boolean),
        source: isBank ? String(r.paper || '').trim() : '',
        // A figure, when the content pass cropped one. Path is under public/.
        img: image ? (image.startsWith('/') ? image : `/${image}`) : '',
        imgAlt: String(r.image_alt || '').trim() || `شكل سؤال ${r.question_no} — ${String(r.chapter || '').trim()}`,
        figNote: FIGURE.test(String(r.question_text || '')) && !image,
      });
    }
  }

  for (const sid of Object.keys(order)) {
    order[sid].sort((a, b) => a.key - b.key || a.pid.localeCompare(b.pid));
    const pids = order[sid].map((o) => o.pid);
    const meta = SUBJECT_META[sid];
    const snapLang = (snap.subjects || []).find((x) => x.slug === sid);
    subjectInfo[sid] = {
      id: sid,
      // لغة تدريس المادة من القاعدة (lang)، والسقوط على السلاج لو العمود لسه مش موجود.
      lang: (snapLang && snapLang.lang) || (/_en$/.test(String(sid)) ? 'en' : 'ar'),
      name: meta.name,
      stream: meta.stream,
      unitName: meta.unitName,
      unitPlural: meta.unitPlural,
      title: meta.title,
      bookTitle: meta.bookTitle,
      bookUrl: meta.bookUrl,
      papers: pids,
    };
    chapters[sid] = [...chapterIds[sid].values()].sort((a, b) => a.id - b.id);
  }

  // ورقة من غير ولا سؤال مش ورقة: بتختفي من كل مادة لحد ما محتواها ييجي.
  // القاعدة عامة عشان محدش يحتاج يفتكر يمسحها من الداتابيز يدويًا.
  const withQuestions = new Set(questions.map((q) => q.paper));
  for (const slug of Object.keys(papers)) {
    if (withQuestions.has(slug)) continue;
    delete papers[slug];
    for (const sid of Object.keys(order)) order[sid] = order[sid].filter((x) => (typeof x === 'string' ? x : x.pid) !== slug);
  }

  const rank = {};
  for (const sid of Object.keys(order)) order[sid].forEach((o, i) => { rank[o.pid] = i; });
  questions.sort((a, b) => (rank[a.paper] - rank[b.paper]) || (a.qno - b.qno));

  return { PAPERS: papers, SUBJECT_INFO: subjectInfo, CHAPTERS: chapters, QUESTIONS: questions, HELD: { bySubject: heldBySubject, byPaper: heldByPaper }, STATS: {} };
}


// The same content, built from the Supabase snapshot that tools/fetch-content.mjs
// writes at build time. Slugs and ids are already resolved there.
export function buildFromSnapshot(snap) {
  const papers = {};
  const subjectInfo = {};
  const chapters = {};
  const questions = [];
  const order = {};
  const heldBySubject = {};
  const heldByPaper = {};
  const yearOf = (y) => toAr(String(y || '').replace(/[^0-9]/g, '') || '٢٠٢٦');
  // الأوراق اللي ليها أسئلة فعلًا. لابل «الإجابة من إعدادنا» مالوش معنى على ورقة
  // PDF فاضية: مفيش إجابة على الصفحة عشان تبقى إجابتنا.
  const papersWithQs = new Set();
  for (const q of snap.questions || []) {
    const ans = String(q.correct_choice ?? '').trim();
    if (q.paper_slug && (String(q.type || '').trim() === 'essay' || ans)) papersWithQs.add(q.paper_slug);
  }

  for (const p of snap.papers || []) {
    if (!p.subject_slug) continue;
    const meta = SUBJECT_META[p.subject_slug] || {};
    // اسم الورقة في مادة عربي بيتعرض بأرقام عربي-هندية زي باقي الواجهة:
    // «النموذج الاسترشادي ٢٠٢٦» مش «2026». في مسار اللغات الأرقام لاتينية.
    const rawName = String(p.name_ar || p.label || p.slug).trim();
    const clean = /_en$/.test(String(p.subject_slug || ''))
      ? rawName
      : rawName.replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
    const provenance = String(p.label || '').trim();
    // لابل «الإجابة من إعدادنا» اتشال: كلام داخلي بينا ومينفعش يظهر للطالب.
    const ownSuffix = '';
    papers[p.slug] = {
      id: p.slug,
      year: yearOf(p.year),
      subject: p.subject_slug,
      label: clean + ownSuffix,
      provenance,
      badge: badgeOf(provenance),
      short: `${meta.name || p.subject_slug} — ${clean}${ownSuffix}`,
      full: `${clean}${ownSuffix} — ${meta.name || p.subject_slug} — ${yearOf(p.year)}`,
      url: p.url || '',
      kind: p.kind || 'model',
      // الشارة بتقرا من الحقل ده (هل دي ورقة وزارة) — من غيره بيسقط هنا وبيوصل
      // للصفحة undefined، فأي حقل جديد في الداتابيز لازم يتضاف في القايمة دي.
      is_official_paper: p.is_official_paper === true,
      marks_source: p.marks_source || 'unknown',
      mark_scheme: p.mark_scheme || '',
      // الدرجة الكلية المعلنة للورقة (مقارنة بمجموع درجات الأسئلة المرفوعة).
      total_marks: p.total_marks ?? null,
      // لينك الورقة الأصلية (PDF) — من غير السطر ده الورقة بتوصل من الداتابيز
      // وبعدين يتوه هنا، والزرار ما يظهرش أبدًا.
      pdf_url: p.pdf_url || '',
    };
    (order[p.subject_slug] = order[p.subject_slug] || []).push(p.slug);
  }

  const bySubject = {};
  for (const c of snap.chapters || []) (bySubject[c.subject_slug] = bySubject[c.subject_slug] || []).push(c);

  const chapterIdBy = {};
  const firstChapter = {};
  for (const s of snap.subjects || []) {
    const sid = s.slug;
    const pids = order[sid] || [];
    if (!pids.length) continue;
    const meta = SUBJECT_META[sid] || {};
    subjectInfo[sid] = {
      id: sid,
      name: s.name_ar || meta.name || sid,
      stream: s.stream || meta.stream || 'science',
      unitName: s.unit_name || meta.unitName || 'باب',
      unitPlural: s.unit_plural || meta.unitPlural || 'أبواب',
      title: `${s.name_ar || meta.name || sid} — الصف الثالث الثانوي`,
      bookTitle: meta.bookTitle || '',
      bookUrl: meta.bookUrl || '',
      papers: pids,
    };
    const list = (bySubject[sid] || []).slice().sort((a, b) => (a.number || 0) - (b.number || 0));
    const used = new Set();
    chapters[sid] = list.map((c) => {
      let id = Number(c.number) || 0;
      if (!id || used.has(id)) { id = 1; while (used.has(id)) id += 1; }
      used.add(id);
      const name = String(c.name_ar || '').trim() || `${subjectInfo[sid].unitName} ${id}`;
      chapterIdBy[`${sid}|${name}`] = id;
      return { id, name };
    });
    if (chapters[sid].length) firstChapter[sid] = chapters[sid][0].id;
  }

  const unmatchedChapters = new Map(); // «مادة · اسم الباب» -> عدد الأسئلة
  const dropped = []; // أسئلة ملهاش إجابة مقروءة أو فيها اختيار فاضي
  for (const q of snap.questions || []) {
    const sid = q.subject_slug;
    if (!sid || !papers[q.paper_slug]) continue;
    // الحجب (الاختفاء) للحالات اللي السؤال فيها مش قابل للإجابة.
    // علامة «فيه خلاف» بتوصل للصفحة (سطر هادي تحت نص السؤال)، مش تحذير.
    const isFlagged = q.flagged === true || q.flagged === 'true';
    // الصف المحجوب مايوصلش لأي صفحة: الحجب في الداتابيز لازم يبان على الموقع.
    if (isFlagged) continue;
    const rawType = String(q.type || '').trim();
    // الأسئلة القصيرة والمقالية بتتعرض بنفس الواجهة: بلا اختيارات + إجابة نموذجية.
    const type = (rawType === 'essay' || rawType === 'short_answer' || rawType === 'short') ? 'essay' : 'mcq';
    const choices = type === 'mcq'
      ? (() => {
          const c = ['choice_a', 'choice_b', 'choice_c', 'choice_d', 'choice_e'].map((k) => String(q[k] ?? '').trim());
          while (c.length && !c[c.length - 1]) c.pop();
          return c;
        })()
      : null;
    const rawAnswer = type === 'mcq' ? answerIndex(q.correct_choice) : null;
    // اختيار فاضي = صف مكسور: بيتشال ويتسجل. سؤال من غير مفتاح منشور بيفضل
    // ظاهر من غير تصحيح (زي مسار الداتا الحيّة).
    if (type === 'mcq' && choices.some((c) => !c)) {
      dropped.push(q.external_id);
      continue;
    }
    const answer = type === 'mcq' && rawAnswer < 0 ? null : rawAnswer;
    const chName = String(q.chapter_name || '').trim();
    const chKey = `${sid}|${chName}`;
    // الشابتر بيتحدد باسم الباب. لو الاسم مش مطابق بالحرف كان السؤال بيروح
    // بصمت لأول باب في المادة — عيب محتوى مخفي. بنسجّل الاسم بدل ما نخبّيه،
    // والبناء بيطبع تحذير بيه في الآخر (مش خطأ: النشر بيكمّل).
    let ch = chapterIdBy[chKey];
    if (!ch) {
      ch = firstChapter[sid] || 1;
      const k = `${sid} · ${chName || '(بلا اسم)'}`;
      unmatchedChapters.set(k, (unmatchedChapters.get(k) || 0) + 1);
    }
    const img = String(q.image || '').trim();
    const text = String(q.question_text || '').trim();
    questions.push({
      id: q.external_id,
      // معرّف ثابت مبني على المحتوى (مش على الترتيب). بيتولد في fetch-content.
      qid: q.qid || '',
      subject: sid,
      lang: 'ar',
      ch,
      paper: q.paper_slug,
      qno: Number(q.question_no),
      marks: Number(q.marks || 0),
      passageId: String(q.passage_id || ''),
      type,
      text,
      choices,
      answer,
      steps: splitSteps(q.solution_ar),
      final: String(q.final_answer || '').trim(),
      ...hintPair(q, isEnglishSubject(sid)),
      solutionEn: String(q.solution_en || '').trim(),
      keyTerms: Array.isArray(q.key_terms) ? q.key_terms : [],
      // الدرس اللي السؤال تابع له، لو اللودر جابه. الشابتر بيقسم بيه.
      lesson: q.lesson || null,
      source: '',
      img: img ? (img.startsWith('/') ? img : `/${img}`) : '',
      imgAlt: String(q.image_alt || '').trim() || `شكل سؤال ${q.question_no}`,
      figNote: FIGURE.test(text) && !img,
      // سبب الخلاف: true = الكتاب المطبوع فيه اختلاف في الأرقام.
      disputed: q.has_dispute === true || q.has_dispute === 'true',
      // نسب الطلاب على السؤال (n محاولات، ok صح من أول مرة، ch عدّ كل اختيار).
      stats: SNAP_STATS[q.external_id] || null,
      // نوت الطالب: «نوت: …» في provenance، وبيفتحه زرار جنب الشرح.
      note: (() => {
        const m = String(q.answer_provenance || '').trim().match(/^note:\s*([\s\S]+)$/i);
        return m ? m[1].trim() : '';
      })(),
    });
  }

  if (unmatchedChapters.size) {
    console.warn(`[content] ${unmatchedChapters.size} اسم باب مش مطابق: الأسئلة دي اتحطت في أول باب في المادة. الأسماء والعدد:`);
    for (const [k, n] of [...unmatchedChapters].sort((a, b) => b[1] - a[1])) console.warn(`[content]   ${n} سؤال · ${k}`);
  } else {
    console.log('[content] chapter names: every question matched its chapter by name');
  }
  if (dropped.length) {
    console.warn(`[content] ${dropped.length} سؤال مش هيظهر على الموقع: إجابة مش مقروءة أو اختيار فاضي — ${dropped.slice(0, 20).join(', ')}${dropped.length > 20 ? ' …' : ''}`);
  }

  // ورقة من غير ولا سؤال مش ورقة: بتختفي من كل مادة لحد ما محتواها ييجي.
  // القاعدة عامة عشان محدش يحتاج يفتكر يمسحها من الداتابيز يدويًا.
  const withQuestions = new Set(questions.map((q) => q.paper));
  for (const slug of Object.keys(papers)) {
    if (withQuestions.has(slug)) continue;
    // ورقة ليها لينك PDF بتفضل ظاهرة: الورقة الأصلية فايدة لوحدها للطالب،
    // وصفحتها بتقول إنها لسه مش متاحة للتمرين. اللي مالوش أسئلة ولا PDF بيتشال.
    if (String(papers[slug].pdf_url || '').trim()) continue;
    delete papers[slug];
    for (const sid of Object.keys(order)) order[sid] = order[sid].filter((x) => (typeof x === 'string' ? x : x.pid) !== slug);
  }

  const rank = {};
  for (const sid of Object.keys(order)) order[sid].forEach((pid, i) => { rank[pid] = i; });
  questions.sort((a, b) => (rank[a.paper] ?? 0) - (rank[b.paper] ?? 0) || a.qno - b.qno);

  return { PAPERS: papers, SUBJECT_INFO: subjectInfo, CHAPTERS: chapters, QUESTIONS: questions, HELD: { bySubject: heldBySubject, byPaper: heldByPaper }, STATS: SNAP_STATS };
}

export const AUTO = SNAPSHOT && Array.isArray(SNAPSHOT.questions) && SNAPSHOT.questions.length
  ? buildFromSnapshot(SNAPSHOT)
  : buildAuto();
