// خريطة المواد الرسمية ٢٠٢٦/٢٠٢٧ — نظام ← مسار ← مواد.
// المصدر: قرار ٢٣٤/٢٠٢٥ (مواد ٣ث) + قرار ١٥٠/٢٠٢٦ (البكالوريا).
//
// القاعدة اللي بتحكم الملف كله: **اللغة مش شعبة ولا مسار.** نفس المادة ونفس
// المنهج، والفرق لغة ورقة الأسئلة. فكل مادة ليها سلاج عربي وسلاج إنجليزي
// (biology / biology_en)، والسويتش بيغيّر الرابط مش المادة.
//
// مواد لسه محتواها مش مكتوب على الموقع بتتحط بـ ar: null وبتظهر «قريبًا».

const S = (key, ar, en, labelAr) => ({ key, ar: ar || null, en: en || null, labelAr });

// كتالوج المواد: مفتاح المادة ← السلاجات والاسم
export const SUBJECTS = {
  arabic: S('arabic', 'arabic', null, 'اللغة العربية'),
  lang1: S('lang1', 'lang1', null, 'اللغة الأجنبية الأولى'),
  biology: S('biology', 'biology', 'biology_en', 'الأحياء'),
  chemistry: S('chemistry', 'chemistry', 'chemistry_en', 'الكيمياء'),
  physics: S('physics', 'physics', 'physics_en', 'الفيزياء'),
  math: S('math', 'math', 'math_en', 'الرياضيات'),
  geology: S('geology', 'geology', null, 'الجيولوجيا وعلوم البيئة'),
  'applied-math': S('applied-math', 'applied-math', 'applied-math_en', 'الرياضيات التطبيقية'),
  history: S('history', 'history', null, 'التاريخ'),
  geography: S('geography', 'geography', null, 'الجغرافيا'),
  statistics: S('statistics', 'statistics', 'statistics_en', 'الإحصاء'),
  'programming-ai': S('programming-ai', 'programming-ai', 'programming-ai_en', 'البرمجة والذكاء الاصطناعي'),

  // بكالوريا ٢ — العربي موجود، الباقي لسه
  'arabic-bac2': S('arabic-bac2', 'arabic_bac2', null, 'اللغة العربية'),
  'lang1-bac2': S('lang1-bac2', null, null, 'اللغة الأجنبية الأولى'),
  'history-bac2': S('history-bac2', null, null, 'التاريخ المصري'),
  'physics-bac2': S('physics-bac2', 'physics_bac2', 'physics_bac2_en', 'الفيزياء'),
  'math-bac2': S('math-bac2', 'math_bac2', null, 'الرياضيات'),
  'chemistry-bac2': S('chemistry-bac2', null, 'chemistry_bac2_en', 'الكيمياء'),
  accounting: S('accounting', null, null, 'المحاسبة'),
  'business-admin': S('business-admin', null, null, 'إدارة الأعمال'),
  psychology: S('psychology', null, null, 'علم النفس'),
  'lang2': S('lang2', null, null, 'اللغة الأجنبية الثانية'),
  philosophy: S('philosophy', null, null, 'الفلسفة والمنطق'),
};

// الأنظمة. بكالوريا ٣ متسجّلة وجاهزة بس مخفية: مفيش دفعة فيها السنة دي.
export const SYSTEMS = [
  { id: 'thanaweya', label: 'ثانوية عامة', visible: true },
  { id: 'bac2', label: 'بكالوريا ٢', visible: true },
  { id: 'bac3', label: 'بكالوريا ٣', visible: false },
  { id: 'legacy', label: 'نظام قديم', visible: true },
];

export const LANGS = [
  { id: 'ar', label: 'عربي' },
  { id: 'en', label: 'English' },
];

const track = (id, label, system, core, elective = []) => {
  const all = [...core, ...elective];
  const ar = [...new Set(all.map((s) => s.ar).filter(Boolean))];
  const en = [...new Set(all.map((s) => s.en).filter(Boolean))];
  return {
    id, label, system, core, elective,
    visible: (SYSTEMS.find((s) => s.id === system) || {}).visible !== false,
    // حقول متوافقة مع الصفحات القديمة اللي لسه بتقرا الشكل الأول
    subjects: ar,
    withShared: ar,
    subjectsByLang: { ar, en },
    shared: [...new Set(core.map((s) => s.ar).filter(Boolean))],
    hasLang: en.length > 0,
    subjNames: core.map((s) => s.labelAr).join(' · '),
    missing: all.filter((s) => !s.ar && !s.en).map((s) => s.labelAr),
  };
};

export const TRACKS = [
  // ── ثانوية عامة ────────────────────────────────────────────────
  track('sci-bio', 'علمي علوم', 'thanaweya',
    [SUBJECTS.arabic, SUBJECTS.lang1, SUBJECTS.biology, SUBJECTS.chemistry, SUBJECTS.physics]),
  track('sci-math', 'علمي رياضة', 'thanaweya',
    // «الرياضيات» باسمها الجديد لسه قرار مفتوح: مؤقتًا محتوى math (البحتة).
    [SUBJECTS.arabic, SUBJECTS.lang1, SUBJECTS.math, SUBJECTS.chemistry, SUBJECTS.physics]),
  track('arts', 'أدبي', 'thanaweya',
    [SUBJECTS.arabic, SUBJECTS.lang1, SUBJECTS.history, SUBJECTS.geography, SUBJECTS.statistics]),

  // ── بكالوريا ٢: مشترك + مادة تخصص واحدة من اتنين ────────────────
  track('bac-life', 'الطب وعلوم الحياة', 'bac2',
    [SUBJECTS['arabic-bac2'], SUBJECTS['lang1-bac2'], SUBJECTS['history-bac2']],
    [SUBJECTS['physics-bac2'], SUBJECTS['math-bac2']]),
  track('bac-eng', 'الهندسة وعلوم الحاسب', 'bac2',
    [SUBJECTS['arabic-bac2'], SUBJECTS['lang1-bac2'], SUBJECTS['history-bac2']],
    [SUBJECTS['chemistry-bac2'], SUBJECTS['programming-ai']]),
  track('bac-biz', 'الأعمال', 'bac2',
    [SUBJECTS['arabic-bac2'], SUBJECTS['lang1-bac2'], SUBJECTS['history-bac2']],
    [SUBJECTS.accounting, SUBJECTS['business-admin']]),
  track('bac-arts', 'الآداب والفنون', 'bac2',
    [SUBJECTS['arabic-bac2'], SUBJECTS['lang1-bac2'], SUBJECTS['history-bac2']],
    [SUBJECTS.psychology, SUBJECTS.lang2]),

  // ── بكالوريا ٣ (مخفية): المنهج متسجّل، مفيش محتوى ولا دفعة ──────
  track('bac3-life', 'الطب وعلوم الحياة', 'bac3',
    [SUBJECTS['arabic-bac2'], SUBJECTS['lang1-bac2']],
    [S('biology-bac3', null, null, 'الأحياء (متقدم)'), S('chemistry-bac3', null, null, 'الكيمياء (متقدم)')]),
  track('bac3-eng', 'الهندسة وعلوم الحاسب', 'bac3',
    [SUBJECTS['arabic-bac2'], SUBJECTS['lang1-bac2']],
    [S('math-bac3', null, null, 'الرياضيات (متقدم)'), S('physics-bac3', null, null, 'الفيزياء (متقدم)')]),
  track('bac3-biz', 'الأعمال', 'bac3',
    [SUBJECTS['arabic-bac2'], SUBJECTS['lang1-bac2']],
    [S('econ-bac3', null, null, 'الاقتصاد'), S('accounting-bac3', null, null, 'المحاسبة')]),
  track('bac3-arts', 'الآداب والفنون', 'bac3',
    [SUBJECTS['arabic-bac2'], SUBJECTS['lang1-bac2']],
    [S('psych-bac3', null, null, 'علم النفس'), S('geo-bac3', null, null, 'الجغرافيا')]),

  // ── نظام قديم: نفس محتوى ٣ث اللي عندنا ─────────────────────────
  track('old-sci-bio', 'علمي علوم (قديم)', 'legacy',
    [SUBJECTS.arabic, SUBJECTS.lang1, SUBJECTS.biology, SUBJECTS.chemistry, SUBJECTS.physics, SUBJECTS.geology]),
  track('old-sci-math', 'علمي رياضة (قديم)', 'legacy',
    [SUBJECTS.arabic, SUBJECTS.lang1, SUBJECTS.math, SUBJECTS['applied-math'], SUBJECTS.chemistry, SUBJECTS.physics]),
  track('old-arts', 'أدبي (قديم)', 'legacy',
    [SUBJECTS.arabic, SUBJECTS.lang1, SUBJECTS.history, SUBJECTS.geography, SUBJECTS.psychology, SUBJECTS.philosophy]),
];

// ── مفاتيح التخزين (متغيّرش: اختيارات الطلبة محفوظة بيها) ──────────
export const TRACK_KEY = 'halha:track2';
export const SYSTEM_KEY = 'halha:system';
export const LANG_KEY = 'halha:lang';
export const MAP_KEY = 'halha:map';
export const MAP_VERSION = '2026-2027';

// ── قراءة وكتابة ────────────────────────────────────────────────
export const trackById = (id) => TRACKS.find((t) => t.id === id) || null;
export const visibleTracks = () => TRACKS.filter((t) => t.visible);
export const tracksOfSystem = (system) => visibleTracks().filter((t) => t.system === system);
export const systemOfTrack = (id) => (trackById(id) || {}).system || null;
export const systemById = (id) => SYSTEMS.find((s) => s.id === id) || null;
export const visibleSystems = () => SYSTEMS.filter((s) => s.visible);

// كل مواد المسار: المشتركة + الاختياري (لو الطالب اختار)
const entriesOf = (id, electiveKey = null) => {
  const t = trackById(id);
  if (!t) return [];
  const core = t.core || [];
  const el = electiveKey ? (t.elective || []).filter((s) => s.key === electiveKey) : [];
  return [...core, ...el];
};

// مواد المسار ككائنات كاملة (للكروت وسويتش اللغة)
export const subjectEntriesOfTrack = (id, electiveKey = null) => entriesOf(id, electiveKey);

// سلاجات المسار بلغة معيّنة — الشكل القديم اللي صفحات كتير بتقراه
export const subjectsOfTrack = (id, lang = 'ar', electiveKey = null) => {
  const out = [];
  for (const s of entriesOf(id, electiveKey)) {
    const slug = lang === 'en' ? (s.en || s.ar) : s.ar;
    if (slug) out.push(slug);
  }
  return [...new Set(out)];
};

// مواد المسار اللي لسه محتواها مش مكتوب (بتظهر «قريبًا»)
export const pendingOfTrack = (id, electiveKey = null) => {
  const t = trackById(id);
  if (!t) return [];
  const list = electiveKey ? entriesOf(id, electiveKey) : [...(t.core || []), ...(t.elective || [])];
  return list.filter((s) => !s.ar && !s.en);
};

// ── الانتقال الآمن من الشكل القديم ──────────────────────────────
// الشكل القديم: {id} أو {id:'bac', bac:'bac-eng'} أو {system:'bac', track}.
// القديم كان فيه نظام اسمه 'bac' واحد؛ بقى 'bac2' (وبكالوريا ٣ مخفية).
export const migrateTrack = (saved) => {
  if (!saved || typeof saved !== 'object') return null;
  let id = saved.track || saved.id || null;
  if (id === 'bac') id = saved.bac && trackById(saved.bac) ? saved.bac : 'bac-eng';
  const t = trackById(id);
  if (!t) return null;
  const system = saved.system === 'bac' ? 'bac2' : (saved.system || t.system);
  return { system: t.system || system, track: t.id, elective: saved.elective || null, lang: saved.lang || null };
};

export const choiceOf = (saved) => migrateTrack(saved);

// بنكتب الشكل الجديد ومعه id، عشان أي كود لسه بيقرا id يشتغل زي الأول.
export const choiceToSave = (choice) => {
  if (!choice || !choice.track) return null;
  const out = { system: choice.system, track: choice.track, id: choice.track };
  if (choice.elective) out.elective = choice.elective;
  if (choice.lang) out.lang = choice.lang;
  return out;
};

// توافق مع اللي كان بيناديها قبل كده
export const BAC_TRACKS = tracksOfSystem('bac2');
export const BAC_CORE = ['arabic_bac2', 'lang1_bac2', 'history_bac2'];
export const BAC_CORE_MISSING = [];
