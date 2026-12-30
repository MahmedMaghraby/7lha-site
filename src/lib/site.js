import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { PAPERS, SUBJECTS, SUBJECT_INFO, CHAPTERS, QUESTIONS } from '../data/content.js';
import { isEnglishSubject } from './subject-lang.js';
export { isEnglishSubject };

/* مقاس الشكل الحقيقي من الهيدر بتاع ملف WebP. الصفحة كانت بتحجز ١٢٠٠×٦٧٥
   لكل صورة، وده مش مقاس أغلبهم، فالصورة بتزيح المحتوى لما تحمل. */
const DIM_CACHE = new Map();
export const figureDims = (imgPath) => {
  if (!imgPath) return null;
  if (DIM_CACHE.has(imgPath)) return DIM_CACHE.get(imgPath);
  let dims = null;
  try {
    const rel = String(imgPath).replace(/^\//, '');
    const file = path.join(process.cwd(), 'public', rel);
    const b = readFileSync(file);
    if (b.length > 30 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
      const chunk = b.toString('ascii', 12, 16);
      if (chunk === 'VP8 ') dims = { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
      else if (chunk === 'VP8L') { const bits = b.readUInt32LE(21); dims = { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 }; }
      else if (chunk === 'VP8X') dims = { w: b.readUIntLE(24, 3) + 1, h: b.readUIntLE(27, 3) + 1 };
    }
  } catch (e) { dims = null; }
  DIM_CACHE.set(imgPath, dims);
  return dims;
};

export const SITE_NAME = 'حلّها';
export const SITE_URL = (import.meta.env && import.meta.env.SITE) || 'https://7lha-site.mahmedmostafa970-9ab.workers.dev';
export const absUrl = (path) => new URL(path, SITE_URL).href;

/* الصورة بتتحط في الصفحة بس لو الملف موجود فعلاً في public/figures.
   بنقرا أسماء الملفات من جذر المشروع (process.cwd) مش من مسار الموديول،
   لأن البناء على السيرفر بيلفّ الموديول في مكان تاني. */
let FIG_SET = null;
const figureSet = () => {
  if (FIG_SET) return FIG_SET;
  FIG_SET = new Set();
  const bases = [
    path.join(process.cwd(), 'public', 'figures'),
    path.join(process.cwd(), 'figures'),
    path.join(process.cwd(), 'dist', 'figures'),
  ];
  for (const base of bases) {
    try {
      for (const f of readdirSync(base)) FIG_SET.add(f);
    } catch (e) {}
  }
  return FIG_SET;
};
export const figureExists = (img) => {
  if (!img) return false;
  const name = String(img).split('?')[0].split('/').pop();
  try {
    return figureSet().has(decodeURIComponent(name));
  } catch (e) {
    return false;
  }
};

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const ar = (n) => String(n).replace(/\d/g, (d) => AR_DIGITS[+d]);
// الأرقام في المسار الإنجليزي لاتينية: «Model ١ ٢٠٢٦» مش إنجليزي.
// العدّادات كلها بأرقام غربية (0-9): الأرقام العربية الهندية الصغيرة بتتلخبط —
// الخط بيرسم ٥ كدايرة، والطالب بيقراها صفر ويفتكر الدرس فاضي. الأرقام الغربية
// واضحة في كل الخطوط. أرقام الأسئلة المطبوعة (printed_number) مش بتتغيّر.
export const num = (n, sid) => (n == null ? '' : String(n));
// الكلمة اللي جنب الرقم: «35 questions» على الإنجليزي، «٣٥ سؤالًا» على العربي.
export const qWord = (sid, one = false) => (isEnglishSubject(sid) ? (one ? 'question' : 'questions') : one ? 'سؤال' : 'سؤالًا');

// الصف بيتحسب من المادة، مش ثابت للموقع كله: البرمجة مادة تانية بكالوريا
// (كتاب الوزارة بيقول 2nd Year)، والباقي تالتة. العنوان اللي جاي من المحتوى
// فيه «الصف الثالث الثانوي» مكتوب جواه، فبنستبدله هنا بدل ما نعدّل ملف مولّد.
const SECOND_YEAR = new Set(['programming-ai', 'programming-ai_en']);
// البكالوريا مسار مش صف: الطالب بيختار بكالوريا ولا ثانوية عامة من الأول، فمفيش
// صف يتحط على مادتها. بنرجع سلسلة فاضية، والصفحات بتحذف المسافة لوحدها.
const NO_GRADE = new Set(['physics_bac2_en', 'physics_bac2_ar']);
const isBac = (sid) => NO_GRADE.has(sid) || /(^|_)bac(2|calaureate)?(_|$)/.test(String(sid || ''));
export const gradeLabel = (sid) => (isBac(sid) ? '' : SECOND_YEAR.has(sid) ? 'الصف الثاني الثانوي' : 'الصف الثالث الثانوي');
export const gradeShort = (sid) => (isBac(sid) ? '' : SECOND_YEAR.has(sid) ? '٢ث' : '٣ث');
export const subjectInfo = (sid) => {
  const info = SUBJECT_INFO[sid];
  if (!info) return info;
  const grade = gradeLabel(sid);
  const title = String(info.title || '').replace(/\s*—\s*الصف الثالث الثانوي\s*$/, grade ? ` — ${grade}` : '');
  return { ...info, title, grade };
};
export const subjectName = (sid) => (SUBJECT_INFO[sid] ? SUBJECT_INFO[sid].name : (CATALOG.find((s) => s.id === sid) || {}).name || '');
export const chaptersOf = (sid) => CHAPTERS[sid] || [];
export const questionsOf = (sid) => QUESTIONS.filter((q) => q.subject === sid);
const MIRROR_RE = /(مرآة|مراة|aloostaz|nezakr|archive\.org|wayback|toptalim)/i;
const REPOST_RE = /(إعادة\s*نشر|اعادة\s*نشر|غير\s*موثّ?ق|مرآة|مراة)/;

/* عنوان الورقة اللي الطالب بيشوفه: اسم الورقة والسنة والمادة بس.
   اسم موقع النسخة أو إنها إعادة نشر يفضل في البيانات ومش بيظهر للطالب. */
export const cleanPaperLabel = (raw) =>
  String(raw || '')
    .replace(/\([^)]*[A-Za-z_][^)]*\)/g, ' ')
    .replace(/\(([^)]*)\)/g, (m, inner) => (MIRROR_RE.test(inner) || REPOST_RE.test(inner) ? ' ' : m))
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/\S*\.(com|org|net|dev|info|me)\b\S*/gi, ' ')
    .replace(/من\s+مصدر\s+غير\s+موثّ?ق(\s+من)?/g, ' ')
    .replace(/من\s+مرآة/g, ' ')
    .replace(/نسخة\s+إعادة\s+نشر|نسخة\s+اعادة\s+نشر/g, ' ')
    .replace(/\s*(مرآة|مراة)\s*/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s*[—–-]\s*$/, '')
    .trim();

// ورقة وزارة حقيقية؟ العمود بييجي من الداتابيز (is_official_paper). غيابه = لأ.
export const paperIsOfficial = (pid) => (PAPERS[pid] || {}).is_official_paper === true;

// «نموذج استرشادي» = ورقة مش وزارية واسمها نفسه بيقول إنها نموذج/استرشادي.
// باقي الأوراق (نماذج أسبوعية وأسئلة تدريب) مابتاخدش بادج عشان ما نتهمهاش إنها
// كلام الوزارة.
export const paperIsGuidanceModel = (pid) => {
  const p = PAPERS[pid] || {};
  if (p.is_official_paper === true) return false;
  const t = `${p.label || ''} ${p.full || ''}`;
  // «نموذج الوزارة» اسم بيقول مصدره الوزارة، فمينفعش ياخد بادج «نموذج استرشادي»
  // اللي معناه ورقة مش وزارية.
  if (/نموذج الوزارة/.test(t)) return false;
  return /استرشادي|استرشادية|نموذج/.test(t);
};

export const paperIsUnofficial = (pid) => {
  const p = PAPERS[pid] || {};
  const t = `${p.label || ''} ${p.full || ''}`;
  return MIRROR_RE.test(t) || REPOST_RE.test(t);
};

export const paperOf = (pid) => {
  const p = PAPERS[pid];
  if (!p) return p;
  const label = cleanPaperLabel(p.label) || p.label;
  const full = cleanPaperLabel(p.full) || p.full;
  return { ...p, labelRaw: p.label, label, full, unofficial: paperIsUnofficial(pid) };
};
export const questionCount = (sid) => questionsOf(sid).length;

/* ---- الشعب ----
   أربع مسارات: بكالوريا، علمي علوم، علمي رياضة، أدبي. */
export const TRACKS = [
  { id: 'science', name: 'علمي', sub: [{ id: 'bio', name: 'علوم' }, { id: 'math', name: 'رياضة' }] },
  { id: 'arts', name: 'أدبي' },
];
export const trackKey = (branch, track) => (branch === 'arts' ? 'arts' : `science-${track || 'bio'}`);

/* مين بيدرس إيه. المفاتيح هي سلاجات المواد، والمادة اللي مش مذكورة بتظهر في كل الشعب. */
const SUBJECT_TRACKS = {
  biology: ['science-bio'],
  biology_en: ['science-bio'],
  geology: ['science-bio'],
  geography: ['arts'],
  math: ['science-math'],
  math_en: ['science-math'],
  'applied-math': ['science-math'],
  'applied-math_en': ['science-math'],
  chemistry: ['science-bio', 'science-math'],
  chemistry_en: ['science-bio', 'science-math'],
  physics: ['science-bio', 'science-math'],
  physics_en: ['science-bio', 'science-math'],
  history: ['arts'],
  statistics: ['arts'],
  statistics_en: ['arts'],
  // بكالوريا مسار لوحده: البرمجة والذكاء الاصطناعي (عربي وإنجليزي) وفيزياء بكالوريا إنجليزي.
  'programming-ai': ['bac'],
  'programming-ai_en': ['bac'],
  physics_bac2_en: ['bac'],
};

export const subjectStream = (sid) => ((SUBJECT_INFO[sid] || {}).stream === 'arts' ? 'arts' : 'science');
export const tracksOf = (sid) => SUBJECT_TRACKS[sid] || ['arts', 'science-bio', 'science-math'];

export const isReady = (sid) => !!(SUBJECT_INFO[sid] && (SUBJECT_INFO[sid].papers || []).length) && questionsOf(sid).length > 0;

const ARABIC_LETTERS = /[\u0600-\u06FF]/;
export const unitWord = (sid, plural = false) => {
  const info = SUBJECT_INFO[sid] || {};
  const isEn = isEnglishSubject(sid);
  const db = (plural ? (info.unitPlural || info.unit_plural) : (info.unitName || info.unit_name)) || '';
  // مادة إنجليزي ووحدة عربية في الداتا (البرمجة وفيزياء البكالوريا عندهم «وحدات»):
  // بنعرض Chapter/Chapters بدلها من غير ما نلمس الداتا، عشان الصفحة تطلع إنجليزي كاملة.
  if (isEn && (!db || ARABIC_LETTERS.test(db))) return plural ? 'Chapters' : 'Chapter';
  const fallback = subjectStream(sid) === 'arts' ? (plural ? 'فصول' : 'فصل') : (plural ? 'أبواب' : 'باب');
  return db || fallback;
};

/* مواد رسمية لسه من غير محتوى — بتظهر «قريبًا» عشان الطالب يشوف اللي جاي */
const SOON = [
  { id: 'arabic', name: 'اللغة العربية', tracks: ['arts', 'science-bio', 'science-math'] },
  { id: 'lang1', name: 'اللغة الأجنبية الأولى', tracks: ['arts', 'science-bio', 'science-math'] },
  // عربي وإنجليزي بكالوريا منهجهم غير ثانوية عامة، فمالهمش نفس المفتاح.
  { id: 'arabic_bac', name: 'اللغة العربية — بكالوريا', tracks: ['bac'] },
  { id: 'lang1_bac', name: 'اللغة الأجنبية الأولى — بكالوريا', tracks: ['bac'] },
  { id: 'geography', name: 'الجغرافيا', tracks: ['arts'] },
];

/* كل المواد اللي في قاعدة البيانات */
export const subjectList = () => {
  const known = Object.keys(SUBJECT_INFO).map((sid) => {
    const info = SUBJECT_INFO[sid];
    return {
      id: sid,
      name: info.name,
      nameEn: info.nameEn || '',
      // اللغة أهم من الشعبة على الكارت: الطالب اللي عايز الفيزياء عربي مش
      // هيفرق معاه إنها علمي، بس هيفرق جدًا إنه يفتح الإنجليزي بالغلط.
      // اللغة من الـid مش من nameEn: الحقل ده مش معبّى لكل المواد في البناء،
      // فـStatistics كانت بتطلع «عربي».
      // اللغة من عمود lang في القاعدة (بيوصل مع السناب شوت)، والسقوط على
      // السلاج لو العمود لسه مش موجود في بناء قديم.
      lang: (info.lang || (isEnglishSubject(sid) ? 'en' : 'ar')),
      langLabel: (info.lang || (isEnglishSubject(sid) ? 'en' : 'ar')) === 'en' ? 'English' : 'عربي',
      stream: info.stream === 'arts' ? 'arts' : 'science',
      tracks: tracksOf(sid),
      unitName: unitWord(sid),
      unitPlural: unitWord(sid, true),
      ready: isReady(sid),
      count: questionsOf(sid).length,
      chapterCount: chaptersOf(sid).length,
    };
  });
  const soon = SOON.filter((s) => !known.some((k) => k.id === s.id)).map((s) => ({
    id: s.id, name: s.name, nameEn: '', stream: s.tracks.includes('arts') && s.tracks.length === 1 ? 'arts' : 'science',
    tracks: s.tracks, unitName: 'باب', unitPlural: 'أبواب', ready: false, count: 0, chapterCount: 0,
  }));
  return [...known, ...soon];
};

export const allSubjects = () => subjectList().filter((s) => s.ready);

export const subjectsForTrack = (key) => subjectList().filter((s) => s.tracks.includes(key));

/* مسار المادة في اللينك: الاسم العربي لو عربي، والسلاج لو فيه حروف لاتينية */
const isArabicName = (n) => /^[\u0600-\u06FF0-9\sـ]+$/.test(String(n || ''));
export const subjectPath = (sid) => {
  const info = SUBJECT_INFO[sid] || {};
  return isArabicName(info.name) ? info.name : sid;
};

export const chapterById = (sid, id) => chaptersOf(sid).find((c) => c.id === Number(id));

export function slug(text, max = 56) {
  const s = String(text)
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[«»"'’‘.,،؛:!?()\[\]{}<>\/\\|+*=_~`^%$#@&]/g, ' ')
    .replace(/[\s\u00A0]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  return cut.slice(0, Math.max(cut.lastIndexOf('-'), 12)).replace(/-$/, '');
}

export const subjectUrl = (sid) => `/${subjectPath(sid)}/`;
export const chapterUrl = (sid, ch) => `${subjectUrl(sid)}الباب/${ch.slug || slug(ch.name)}/`;
export const paperUrl = (sid, pid) => `${subjectUrl(sid)}الورقة/${paperOf(pid).id || slug(paperOf(pid).label)}/`;
export const questionUrl = (q) => `${paperUrl(q.subject, q.paper)}${q.qno}/`;
export const practiceUrl = (sid, ch) => `${subjectUrl(sid)}تدريب/${ch.slug || slug(ch.name)}/`;
export const chapterPath = (sid, chId) => chapterUrl(sid, chapterById(sid, chId));

const firstClause = (text, n = 60) => {
  const t = String(text).replace(/\s+/g, ' ').trim();
  if (t.length <= n) return t;
  const cut = t.slice(0, n);
  const sp = cut.lastIndexOf(' ');
  return (sp > 24 ? cut.slice(0, sp) : cut).replace(/[،.:؟]+$/, '') + '…';
};

export const questionTitle = (q) =>
  `${firstClause(q.text)} — ${subjectName(q.subject)} ٣ث`;

export const questionDescription = (q) => {
  const p = paperOf(q.paper);
  const ch = chapterById(q.subject, q.ch);
  return `${firstClause(q.text, 70)} سؤال ${ar(q.qno)} من ${p.full}، ${ch ? ch.name : ''}. الحل خطوة بخطوة والإجابة الصحيحة.`;
};

export const subjectDescription = (sid) => {
  const info = subjectInfo(sid);
  return `أسئلة ${info.name} للصف الثالث الثانوي مقسمة على ${ar(chaptersOf(sid).length)} ${unitWord(sid, true)} من كتاب الوزارة، ${ar(questionCount(sid))} سؤالًا من امتحانات الوزارة واختبارات تدريبية، بحث في نص السؤال وحل خطوة بخطوة لكل سؤال.`;
};

export const chapterDescription = (sid, ch) => {
  const n = questionsOf(sid).filter((q) => q.ch === ch.id).length;
  return `كل أسئلة ${ch.name} في ${subjectName(sid)} ٣ث: ${ar(n)} سؤالًا من نماذج الوزارة، مع الباب والورقة والسنة والحل خطوة بخطوة.`;
};

export const paperDescription = (pid) => {
  const p = paperOf(pid);
  const n = QUESTIONS.filter((q) => q.paper === pid).length;
  return `${p.full}: ${ar(n)} سؤالًا محلولًا، كل سؤال معلَّم ببابه ورقمه في الورقة، والحل خطوة بخطوة.`;
};

export const chapterQuestions = (sid, chId) => questionsOf(sid).filter((q) => q.ch === Number(chId));
export const paperQuestions = (pid) =>
  QUESTIONS.filter((q) => q.paper === pid).sort((a, b) => a.qno - b.qno);

export const neighbours = (q) => {
  const list = paperQuestions(q.paper);
  const i = list.findIndex((x) => x.id === q.id);
  return { prev: list[i - 1] || null, next: list[i + 1] || null, index: i + 1, total: list.length };
};

export const relatedInChapter = (q, limit = 4) =>
  chapterQuestions(q.subject, q.ch).filter((x) => x.id !== q.id).slice(0, limit);

export const answerLetter = (q) => ['أ', 'ب', 'ج', 'د', 'هـ'][q.answer] || '';

/* الورقة: نوعها وسنتها */
export const paperKind = (pid) => {
  const p = paperOf(pid) || {};
  if (String(p.marks_source || '') === 'guidance') return 'guidance';
  return p.kind || 'model';
};
export const paperYear = (pid) => (paperOf(pid) && paperOf(pid).year) || '٢٠٢٦';
export const paperLabel = (pid) => (paperOf(pid) && (paperOf(pid).label || paperOf(pid).short)) || '';

/* ── تبويب «امتحان كامل»: ٣ مجموعات، واسم واحد لكل ورقة ─────────────
   محمد طلب الترتيب ده بالنص (٢٩ ديسمبر): نماذج استرشادية، امتحانات السنين،
   اختبارات تدريبية — الأحدث الأول — والأسماء بنمط واحد. الأسماء القديمة
   (النموذج الاسترشادي الثالث، سيرفر الوزارة، اختبار تجريبي / يونيو) مش
   بتوصل للطالب. */
const AR2LAT = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };
const latNum = (v) => String(v == null ? '' : v).replace(/[٠-٩]/g, (d) => AR2LAT[d]);
const ORDINAL = {
  'الأول': 1, 'الاول': 1, 'أول': 1, 'اول': 1,
  'الثاني': 2, 'التاني': 2, 'ثاني': 2, 'تاني': 2,
  'الثالث': 3, 'ثالث': 3, 'الرابع': 4, 'رابع': 4, 'الخامس': 5, 'خامس': 5,
};
const paperRawLabel = (pid) => String((paperOf(pid) || {}).label || (paperOf(pid) || {}).name_ar || '');
const paperYearNum = (pid) => {
  const y = latNum(paperYear(pid)).match(/(19|20)\d{2}/);
  if (y) return Number(y[0]);
  const inLabel = latNum(paperRawLabel(pid)).match(/(19|20)\d{2}/);
  return inLabel ? Number(inLabel[0]) : 0;
};
const paperModelNo = (pid) => {
  const raw = latNum(paperRawLabel(pid));
  const paren = raw.match(/\((\d{1,2})\)/);
  if (paren) return Number(paren[1]);
  for (const [w, n] of Object.entries(ORDINAL)) {
    if (raw.includes(w)) return n;
  }
  return 0;
};
// نوع المجموعة: استرشادي / امتحان سنة / تدريبي / غير ده.
export const paperGroup = (pid) => {
  const raw = paperRawLabel(pid);
  if (/استرشادي|نموذج الوزارة/.test(raw)) return 'guidance';
  // نماذج ٢٠٢٦ اللي جاية من سيرفر الوزارة متسمّية في الداتا «اختبار تدريبي»،
  // لكنها نماذج وزارة — مكانها «نماذج استرشادية». (ورقة العربي فيها «مش منشورة
  // على سيرفر الوزارة» فمش بتتحسب.)
  if (/سيرفر الوزارة/.test(raw) && !/مش منشورة/.test(raw)) return 'guidance';
  if (/دور\s*(أول|اول|ثاني|ثان|تاني)/.test(raw)) return 'session';
  if (/تدريب|تجريب/.test(raw)) return 'training';
  return 'other';
};
const paperSessionNo = (pid) => {
  const raw = paperRawLabel(pid);
  if (/دور\s*(ثاني|ثان|تاني)/.test(raw)) return 2;
  if (/دور\s*(أول|اول)/.test(raw)) return 1;
  return 1;
};
export const paperTabLabel = (pid) => {
  const g = paperGroup(pid);
  const y = paperYearNum(pid);
  const n = paperModelNo(pid);
  const ys = y ? String(y).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]) : '';
  const ns = n ? String(n).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]) : '';
  if (g === 'guidance') return ['استرشادي', ys, ns ? `— نموذج ${ns}` : ''].filter(Boolean).join(' ');
  if (g === 'session') return ['دور', paperSessionNo(pid) === 2 ? 'تاني' : 'أول', ys].filter(Boolean).join(' ');
  if (g === 'training') return ['اختبار تدريبي', ys, ns ? `— نموذج ${ns}` : ''].filter(Boolean).join(' ');
  return paperRawLabel(pid) || pid;
};
// رقم الأسبوع في أوراق المذاكرة (Week 4 — ... / الأسبوع ٤ — ...). صفر لو مش ورقة أسبوع.
const paperWeekNo = (pid) => {
  const raw = latNum(paperRawLabel(pid));
  const m = raw.match(/(?:week|الأسبوع|اسبوع)\s*[-–—:]?\s*(\d{1,2})/i);
  return m ? Number(m[1]) : 0;
};
// نوع ورقة الأسبوع: حصة صفّي ← منزلي ← تقييم ← شهري، عشان جوه الأسبوع الواحد يطلعوا بترتيب.
const paperKindNo = (pid) => {
  const raw = latNum(paperRawLabel(pid));
  if (/month|monthly|شهر/i.test(raw)) return 4;
  if (/assess|تقييم/i.test(raw)) return 3;
  if (/home|homework|منزلي/i.test(raw)) return 2;
  if (/class|حصة|صفّي/i.test(raw)) return 1;
  return 0;
};
// مفتاح الترتيب: المجموعة، وبعدها الأحدث، وبعدها الدور/النموذج، وبعدها الأسبوع ونوعه.
// آخر جزئين مهمين لأوراق الأسبوع: كلها نفس السنة ومن غير دور ولا نموذج، فمن غيرهم
// المفتاح بيطلع متساوي والترتيب اللي بيظهر هو ترتيب الداتا (عشوائي).
export const paperSortKey = (pid) => {
  const gi = { guidance: 0, session: 1, training: 2, other: 3 }[paperGroup(pid)] || 3;
  return [gi, -paperYearNum(pid), paperSessionNo(pid), paperModelNo(pid), paperWeekNo(pid), paperKindNo(pid)];
};
