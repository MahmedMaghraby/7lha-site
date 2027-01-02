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
  // الاقتصاد: مادة أساسية ١٠٠ درجة في بكالوريا مسار الأعمال (قرار ١٥٠/٢٠٢٦) ومش عندنا
  // منها ولا سؤال. السلاج فاضي بالقصد: المادة بتظهر «قريبًا» في المسار، ومفيش
  // صفحة بتتبني لحد ما يبقى فيه محتوى — مادة فاضية بتفتح على لا شيء أسوأ من «قريبًا».
  // أول ما تنزل أوراقها، السلاج بيتحط هنا وتظهر لوحدها.
  economics: S('economics', null, null, 'الاقتصاد'),

  // اللغات الأجنبية الثانية (ثانوية عامة) — الطالب بيختار واحدة بس، فكل لغة
  // مادة اختيارية لوحدها. اللغة مش شعبة ولا مسار، فكلها هنا بمفتاح مستقل.
  italian: S('italian', 'italian', null, 'اللغة الإيطالية'),
  spanish: S('spanish', 'spanish', null, 'اللغة الإسبانية'),
  german: S('german', 'german', null, 'اللغة الألمانية'),
  'english-second': S('english-second', 'english2', null, 'اللغة الإنجليزية (لغة ثانية)'),

  // بكالوريا ٢ — العربي موجود، الباقي لسه
  'arabic-bac2': S('arabic-bac2', 'arabic_bac2', null, 'اللغة العربية'),
  'lang1-bac2': S('lang1-bac2', 'english_l1_bac2', null, 'اللغة الأجنبية الأولى'),
  'history-bac2': S('history-bac2', 'egyptian_history_bac2', null, 'التاريخ المصري'),
  'physics-bac2': S('physics-bac2', 'physics_bac2', 'physics_bac2_en', 'الفيزياء'),
  'math-bac2': S('math-bac2', 'math_bac2', 'math_bac2_en', 'الرياضيات'),
  'chemistry-bac2': S('chemistry-bac2', 'chemistry_bac2_ar', 'chemistry_bac2_en', 'الكيمياء'),
  accounting: S('accounting', 'accounting_bac2_ar', 'accounting_bac2_en', 'المحاسبة'),
  'business-admin': S('business-admin', 'business_bac2_ar', 'business_bac2_en', 'إدارة الأعمال'),
  psychology: S('psychology', 'psychology_bac2_ar', null, 'علم النفس'),
  // علم النفس والاجتماع — ثانوية عامة (أدبي). مادة أساسية في الشعبة، ومختلفة عن
  // مادة بكالوريا ٢ اللي فوق، فليها مفتاح وسلاج مستقل.
  'psych-sec3': S('psych-sec3', 'psychology', null, 'علم النفس والاجتماع'),
  'lang2': S('lang2', null, null, 'اللغة الأجنبية الثانية'),
  philosophy: S('philosophy', null, null, 'الفلسفة والمنطق'),
  // الثقافة المالية — مادة اختيارية في مسار الأعمال (بكالوريا ٢).
  'financial-literacy': S('financial-literacy', 'financial_literacy_bac2_ar', 'financial_literacy_bac2_en', 'الثقافة المالية'),
  // لغات بكالوريا ٢: اللغة الأولى والثانية اختيار للطالب، فكل لغة مادة لوحدها.
  'french-first-bac2': S('french-first-bac2', 'french_l1_bac2', null, 'اللغة الفرنسية (لغة أولى)'),
  'french-second-bac2': S('french-second-bac2', 'french_l2_bac2', null, 'اللغة الفرنسية (لغة ثانية)'),
  'italian-bac2': S('italian-bac2', 'italian_l2_bac2', null, 'اللغة الإيطالية'),
  'spanish-bac2': S('spanish-bac2', 'spanish_l2_bac2', null, 'اللغة الإسبانية'),
  'german-bac2': S('german-bac2', 'german_l2_bac2', null, 'اللغة الألمانية'),
  // الصيني كان موجود في الداتابيز (١٨٢ سؤال) ومش في الخريطة خالص، فكان بيقع
  // في «كل المواد» المطوية ومحدش بيشوفه من مسار بكالوريا ٢.
  'chinese-bac2': S('chinese-bac2', 'chinese_l2_bac2', null, 'اللغة الصينية'),
  // لغات ثانوية عامة (كتاب الوزارة ٢٠٢٦/٢٠٢٧) — الفرنساوي أولى وتانية.
  'french-first': S('french-first', 'french_l1', null, 'اللغة الفرنسية (لغة أولى)'),
  'french-second': S('french-second', 'lang2fr', null, 'اللغة الفرنسية (لغة ثانية)'),
};

// مواد بتتدرّس بالعربي للاتنين: العربي واللغة الأولى والتاريخ. مادة التخصص
// اللي مالهاش نسخة إنجليزي بتظهر «قريب» لطالب اللغات، مش بالعربي.
const NEUTRAL = new Set(['arabic', 'lang1', 'history', 'arabic-bac2', 'lang1-bac2', 'history-bac2']);

// الأنظمة. بكالوريا ٣ متسجّلة وجاهزة بس مخفية: مفيش دفعة فيها السنة دي.
export const SYSTEMS = [
  { id: 'thanaweya', label: 'ثانوية عامة', visible: true },
  { id: 'bac2', label: 'بكالوريا ٢', visible: true },
  { id: 'bac3', label: 'بكالوريا ٣', visible: false },
  // نظام قديم اتشال (٢٩ ديسمبر ٢٠٢٦).
  { id: 'legacy', label: 'نظام قديم', visible: false },
];

export const LANGS = [
  { id: 'ar', label: 'عربي' },
  { id: 'en', label: 'English' },
];

// الشعبة = مسار + لغة. «علمي علوم» و«علمي علوم (لغات)» اختيارين مختلفين،
// والكارت بيعرض نسخة لغة الشعبة بس — مفيش سويتش ولا ترجمة من عندنا.
const LANGS_OF_TRACK = ['ar', 'en'];

// أسماء قصيرة لشريحة الهيدر (المساحة على الموبايل ضيقة والاسم الكامل بيتقطع).
const SHORT = {
  'sci-bio': 'علمي علوم', 'sci-math': 'علمي رياضة', arts: 'أدبي',
  'bac-life': 'الطب', 'bac-eng': 'الهندسة', 'bac-biz': 'الأعمال', 'bac-arts': 'الآداب',
  'bac3-life': 'الطب', 'bac3-eng': 'الهندسة', 'bac3-biz': 'الأعمال', 'bac3-arts': 'الآداب',
  'old-sci-bio': 'علمي علوم', 'old-sci-math': 'علمي رياضة', 'old-arts': 'أدبي',
};

const branch = (id, label, system, core, elective = []) => ({ id, label, system, core, elective });

const BRANCHES = [
  // الجيولوجيا مادة أساسية في علمي علوم في نظام الثانوية العامة (أحياء + جيولوجيا
  // جنب الكيمياء والفيزياء)، وأوراق ٢٠٢١–٢٠٢٣ بتاعتها محمّلة بمفتاح وزارة مطبوع.
  // كانت متشالة من المسار فصفحتها كانت ٤٠٤ رغم إن فيها ١٨٨ سؤال — رجّعناها.
  // ملاحظة: المادة `is_active` في القاعدة كانت `false`، ولحد ما اتحوّلت `true`
  // مكانت بتتشال من السنابشوت خالص مهما كان سطر tracks.js موجود.
  branch('sci-bio', 'علمي علوم', 'thanaweya',
    [SUBJECTS.arabic, SUBJECTS.lang1, SUBJECTS.biology, SUBJECTS.geology, SUBJECTS.chemistry, SUBJECTS.physics]),
  // علمي رياضة: البحتة والتطبيقية الاتنين مواد أساسية، مش اختيارية —
  // درجاتهم منفصلة في النظام (٣٠ + ٣٠).
  branch('sci-math', 'علمي رياضة', 'thanaweya',
    [SUBJECTS.arabic, SUBJECTS.lang1, SUBJECTS.math, SUBJECTS['applied-math'], SUBJECTS.chemistry, SUBJECTS.physics]),
  // أدبي: اللغة الأجنبية الثانية مادة أساسية في الشعبة دي، والطالب بيختار لغة
  // واحدة منها — عشان كده الأربع لغات اختياريات مش أساسية.
  branch('arts', 'أدبي', 'thanaweya',
    [SUBJECTS.arabic, SUBJECTS.lang1, SUBJECTS.history, SUBJECTS.geography, SUBJECTS.statistics, SUBJECTS['psych-sec3']],
    [SUBJECTS.italian, SUBJECTS.spanish, SUBJECTS.german, SUBJECTS['english-second'], SUBJECTS['french-first'], SUBJECTS['french-second']]),
  // بكالوريا ٢: مواد المسار كلها إلزامية، مش اختيارية. كانت متحطّة كـelective
  // فالطالب كان بيشوف واحدة بس والباقي مختفي (الكيمياء ٣٨٩ والرياضيات ٣٤٥
  // مكانوش بيظهروا خالص). كلها بقت core.
  branch('bac-life', 'الطب وعلوم الحياة', 'bac2',
    [SUBJECTS['arabic-bac2'], SUBJECTS['lang1-bac2'], SUBJECTS['history-bac2'],
      SUBJECTS['physics-bac2'], SUBJECTS['chemistry-bac2'], SUBJECTS['math-bac2']]),
  branch('bac-eng', 'الهندسة وعلوم الحاسب', 'bac2',
    [SUBJECTS['arabic-bac2'], SUBJECTS['lang1-bac2'], SUBJECTS['history-bac2'],
      SUBJECTS['chemistry-bac2'], SUBJECTS['programming-ai']]),
  branch('bac-biz', 'الأعمال', 'bac2',
    [SUBJECTS['arabic-bac2'], SUBJECTS['lang1-bac2'], SUBJECTS['history-bac2']],
    [SUBJECTS.economics, SUBJECTS.accounting, SUBJECTS['business-admin'], SUBJECTS['financial-literacy'],
      SUBJECTS['french-first-bac2'], SUBJECTS['french-second-bac2'], SUBJECTS['italian-bac2'],
      SUBJECTS['spanish-bac2'], SUBJECTS['german-bac2'], SUBJECTS['chinese-bac2']]),
  branch('bac-arts', 'الآداب والفنون', 'bac2',
    [SUBJECTS['arabic-bac2'], SUBJECTS['lang1-bac2'], SUBJECTS['history-bac2']],
    [SUBJECTS.psychology, SUBJECTS.lang2, SUBJECTS['french-first-bac2'], SUBJECTS['french-second-bac2'],
      SUBJECTS['italian-bac2'], SUBJECTS['spanish-bac2'], SUBJECTS['german-bac2'], SUBJECTS['chinese-bac2']]),
  branch('bac3-life', 'الطب وعلوم الحياة', 'bac3',
    [SUBJECTS['arabic-bac2'], SUBJECTS['lang1-bac2']],
    [S('biology-bac3', null, null, 'الأحياء (متقدم)'), S('chemistry-bac3', null, null, 'الكيمياء (متقدم)')]),
  branch('bac3-eng', 'الهندسة وعلوم الحاسب', 'bac3',
    [SUBJECTS['arabic-bac2'], SUBJECTS['lang1-bac2']],
    [S('math-bac3', null, null, 'الرياضيات (متقدم)'), S('physics-bac3', null, null, 'الفيزياء (متقدم)')]),
  branch('bac3-biz', 'الأعمال', 'bac3',
    [SUBJECTS['arabic-bac2'], SUBJECTS['lang1-bac2']],
    [S('econ-bac3', null, null, 'الاقتصاد'), S('accounting-bac3', null, null, 'المحاسبة')]),
  branch('bac3-arts', 'الآداب والفنون', 'bac3',
    [SUBJECTS['arabic-bac2'], SUBJECTS['lang1-bac2']],
    [S('psych-bac3', null, null, 'علم النفس'), S('geo-bac3', null, null, 'الجغرافيا')]),
  // مفيش «نظام قديم» خلاص (قرار محمد ٢٩ ديسمبر): كل الأسئلة بقت في دروس المنهج
  // الجديد. المسارات القديمة اتشالت من هنا مش اتخفت، عشان أي حد لسه مخزّن اختيار
  // قديم يرجع للاندنج بدل ما يشوف مواد مش في منهجه.
];

const buildTrack = (b, lang) => {
  const all = [...b.core, ...b.elective];
  // المواد الأساسية (عربي، تاريخ مصري، لغة أولى/إنجليزي) مالهاش نسخة إنجليزي
  // ومش مواد تخصص: بتتدرّس بالعربي للاتنين. فمسار اللغات بياخد نسختها العربية
  // بدل ما تختفي. مواد التخصص بس هي اللي ليها نسختين.
  // المواد اللي بتتدرّس بالعربي للاتنين مهما كانت لغة الشعبة: العربي واللغة
  // الأولى والتاريخ. دي اللي مسار اللغات بياخد نسختها العربية.
  const slugOf = (s) => (lang === 'en' ? (s.en || (NEUTRAL.has(s.key) ? s.ar : null)) : s.ar);
  const ar = [...new Set(all.map((s) => s.ar).filter(Boolean))];
  const en = [...new Set(all.map((s) => s.en).filter(Boolean))];
  return {
    id: lang === 'ar' ? b.id : `${b.id}-en`,
    baseId: b.id,
    lang,
    label: lang === 'ar' ? b.label : `${b.label} (لغات)`,
    // الاسم القصير للشريحة: «الهندسة» بدل «الهندسة وعلوم الحاسب»
    short: (SHORT[b.id] || b.label) + (lang === 'en' ? ' (لغات)' : ''),
    system: b.system,
    core: b.core,
    elective: b.elective,
    visible: (SYSTEMS.find((x) => x.id === b.system) || {}).visible !== false,
    subjects: all.map(slugOf).filter(Boolean),
    withShared: all.map(slugOf).filter(Boolean),
    subjectsByLang: { ar: lang === 'ar' ? ar : [], en: lang === 'en' ? en : [] },
    shared: b.core.map(slugOf).filter(Boolean),
    hasLang: lang === 'en',
    subjNames: b.core.map((s) => s.labelAr).join(' · '),
    // الناقص = مواد أساسية في الشعبة ملهاش نسخة باللغة دي (الاختياري بيتحسب لوحده)
    missing: b.core.filter((s) => !slugOf(s)).map((s) => s.labelAr),
  };
};

// مسار «أدبي» ملوش نسخة لغات (قرار محمد ٢٩ ديسمبر): المسار ده مش موجود أصلًا
// في المدارس، فإظهار «أدبي (لغات)» كان بيوعد الطالب بحاجة مش موجودة.
const NO_LANG_VARIANT = new Set(['arts']);

export const TRACKS = BRANCHES.flatMap((b) =>
  LANGS_OF_TRACK
    .filter((lang) => lang === 'ar' || (!NO_LANG_VARIANT.has(b.id) && [...b.core, ...b.elective].some((s) => s.en)))
    .map((lang) => buildTrack(b, lang))
);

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
// سلاجات مواد الشعبة — بلغة الشعبة نفسها. مفيش سقوط على اللغة التانية:
// طالب لغات مش هيشوف نسخة عربي، ومادة مش مترجمة بتظهر «قريبًا».
export const subjectsOfTrack = (id, _lang = null, electiveKey = null) => {
  const t = trackById(id);
  const lang = t ? t.lang : 'ar';
  const out = [];
  for (const s of entriesOf(id, electiveKey)) {
    // المواد الأساسية (electiveKey فاضي) مالهاش نسخة إنجليزي وبتتدرّس بالعربي
    // للاتنين، فمسار اللغات بياخد نسختها العربية. مادة التخصص اللي مالهاش نسخة
    // إنجليزي بتفضل «قريب» بدل ما تتعرض بالعربي لطالب لغات.
    const slug = lang === 'en' ? (s.en || (NEUTRAL.has(s.key) ? s.ar : null)) : s.ar;
    if (slug) out.push(slug);
  }
  return [...new Set(out)];
};

// خيارات مادة التخصص اللي ليها نسخة بلغة الشعبة نفسها — مفيش خيار بلغة تانية.
export const electivesOfTrack = (id) => {
  const t = trackById(id);
  if (!t) return [];
  // بتظهر لو ليها نسخة باللغة دي، أو لو محتواها لسه مش مكتوب خالص (تظهر «قريبًا»).
  // اللي بتستبعد: مادة موجودة باللغة التانية بس — دي مش بتتكتب لطالب اللغة دي.
  return (t.elective || [])
    .filter((s) => (t.lang === 'en' ? s.en : s.ar) || (!s.ar && !s.en))
    .map((s) => ({ key: s.key, label: s.labelAr, slug: t.lang === 'en' ? s.en : s.ar }));
};

// مواد المسار اللي لسه محتواها مش مكتوب (بتظهر «قريبًا»)
export const pendingOfTrack = (id, electiveKey = null) => {
  const t = trackById(id);
  if (!t) return [];
  const list = electiveKey ? entriesOf(id, electiveKey) : [...(t.core || []), ...(t.elective || [])];
  // مادة التخصص اللي مالهاش نسخة بلغة الشعبة بتظهر «لسه بنجهّز» — مش بتختفي
  // ومش بتتعرض بلغة تانية. المواد المحايدة (عربي/لغة أولى/تاريخ) مستثناة
  // لأنها بتتدرّس بالعربي للاتنين وبتظهر عادي.
  const has = (s) => (t.lang === 'en' ? s.en : s.ar);
  return list.filter((s) => (!s.ar && !s.en) || (!electiveKey && !NEUTRAL.has(s.key) && !has(s)));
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
  return { system: t.system, track: t.id, lang: t.lang, elective: saved.elective || null };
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
