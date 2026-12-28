// نظامين، وجوّه كل نظام مساراته.
// ثانوية عامة: علمي علوم، علمي رياضة، أدبي. بكالوريا: الأربعة اللي في القرار
// الوزاري ١٥٠/٢٠٢٦.
// اللغة مش مسار: كل مادة ليها سلاج عربي وسلاج إنجليزي (biology وbiology_en)،
// فالمسار بيحدد المواد، واللغة سويتش جوّه المسارين العلميين بس.
//
// المواد المشتركة بتتبع النظام مش المسار: عربي ثانوية عامة غير عربي بكالوريا
// (منهج تاني خالص)، فلكل نظام مفاتيحه.
const SCIENCE = {
  'sci-bio': {
    ar: ['biology', 'chemistry', 'physics', 'geology'],
    en: ['biology_en', 'chemistry_en', 'physics_en'],
  },
  'sci-math': {
    ar: ['math', 'chemistry', 'physics'],
    en: ['math_en', 'chemistry_en', 'physics_en'],
  },
};

const ARTS = { ar: ['history', 'statistics', 'statistics_en', 'geography'] };

const SHARED_THANAWEYA = ['arabic', 'lang1'];
// عربي وإنجليزي بكالوريا مواد مستقلة في الداتا (arabic_bac / lang1_bac)،
// لسه من غير محتوى فبيظهروا «قريبًا».
const SHARED_BAC = ['arabic_bac', 'lang1_bac', 'history'];

// مواد في قرار البكالوريا ولسه مش على الموقع خالص: بنقولها للطالب بدل ما
// نعلّم له حاجة وهمية.
const BAC_MISSING = {
  'bac-life': [],
  'bac-eng': [],
  'bac-biz': ['الاقتصاد'],
  'bac-arts': ['الجغرافيا'],
};

const union = (m) => [...new Set([].concat(...Object.values(m)))];

export const LANGS = [
  { id: 'ar', label: 'عربي' },
  { id: 'en', label: 'لغات' },
];

export const SYSTEMS = [
  { id: 'thanaweya', label: 'ثانوية عامة' },
  { id: 'bac', label: 'بكالوريا' },
];

const track = (id, label, system, hasLang, subjectsByLang, shared) => {
  const subjects = union(subjectsByLang);
  return {
    id,
    label,
    system,
    hasLang,
    subjectsByLang,
    shared,
    subjects,
    withShared: [...new Set([...subjects, ...shared])],
    missing: BAC_MISSING[id] || [],
  };
};

export const TRACKS = [
  track('sci-bio', 'علمي علوم', 'thanaweya', true, SCIENCE['sci-bio'], SHARED_THANAWEYA),
  track('sci-math', 'علمي رياضة', 'thanaweya', true, SCIENCE['sci-math'], SHARED_THANAWEYA),
  track('arts', 'أدبي', 'thanaweya', false, ARTS, SHARED_THANAWEYA),
  track('bac-life', 'الطب وعلوم الحياة', 'bac', false, { ar: ['biology', 'chemistry'] }, SHARED_BAC),
  track('bac-eng', 'الهندسة وعلوم الحاسب', 'bac', false, { ar: ['math', 'physics', 'programming-ai'] }, SHARED_BAC),
  track('bac-biz', 'الأعمال', 'bac', false, { ar: ['math'] }, SHARED_BAC),
  track('bac-arts', 'الآداب والفنون', 'bac', false, { ar: ['statistics'] }, SHARED_BAC),
];

export const TRACK_KEY = 'halha:track2';
export const SYSTEM_KEY = 'halha:system';
export const LANG_KEY = 'halha:lang';

export const trackById = (id) => TRACKS.find((t) => t.id === id) || null;
export const tracksOfSystem = (system) => TRACKS.filter((t) => t.system === system);
export const systemOfTrack = (id) => (trackById(id) || {}).system || null;
export const systemById = (id) => SYSTEMS.find((s) => s.id === id) || null;

export const subjectsOfTrack = (id, lang = 'ar') => {
  const t = trackById(id);
  if (!t) return [];
  const byLang = t.subjectsByLang || {};
  return byLang[lang] || byLang.ar || t.subjects || [];
};

// الاختيار المحفوظ: الشكل القديم كان {id} أو {id:'bac', bac:'bac-eng'}،
// والجديد {system, track}. بنقرا الاتنين عشان اختيار الطالب القديم ميتكسرش.
export const choiceOf = (saved) => {
  if (!saved || typeof saved !== 'object') return null;
  const id = saved.track || saved.id;
  if (!id) return null;
  // بكالوريا كانت مسار واحد كبير ومعه برنامج جوّه.
  if (id === 'bac') {
    const inner = saved.bac && trackById(saved.bac) ? saved.bac : 'bac-eng';
    return { system: 'bac', track: inner };
  }
  const t = trackById(id);
  if (!t) return null;
  return { system: t.system, track: t.id };
};

// بنكتب الشكل الجديد ومعه id، عشان أي كود لسه بيقرا id يشتغل زي الأول.
export const choiceToSave = (choice) => {
  if (!choice || !choice.track) return null;
  const out = { system: choice.system, track: choice.track, id: choice.track };
  if (choice.system === 'bac') out.bac = choice.track;
  return out;
};

// متوافق مع اللي كان بيناديها قبل كده.
export const BAC_TRACKS = tracksOfSystem('bac');
export const BAC_CORE = SHARED_BAC;
export const BAC_CORE_MISSING = [];
