// أربع مسارات: بكالوريا، علمي علوم، علمي رياضة، أدبي.
// اللغة مش مسار: كل مادة ليها سلاج عربي وسلاج إنجليزي (biology وbiology_en)،
// فالمسار بيحدد المواد، واللغة سويتش جوّه المسارين العلميين بس.
// أدبي ملهوش سويتش: التاريخ والإحصاء عربي، والإحصاء الإنجليزي أدبي برضه.
// بكالوريا كمان ملهوش سويتش: مادته اسمها بيقول لغتها (البرمجة عربي،
// البرمجة والفيزياء إنجليزي)، فسويتش فوقيها هيخلي الطالب يشوف مواد مش بتاعته.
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

const ARTS = { ar: ['history', 'statistics', 'statistics_en'] };

const BAC = { ar: ['programming-ai', 'programming-ai_en', 'physics_bac2_en'] };

// المواد المشتركة: في كل مسار، وبنفس الشكل على «عربي» و«لغات».
// السويتش بيبدّل مواد التخصص بس (أحياء عربي ↔ Biology مثلاً).
// بكالوريا بياخد التاريخ كمان، وأدبي عنده التاريخ أصلًا في مواده.
const SHARED = ['arabic', 'lang1'];
const SHARED_BAC = ['arabic', 'lang1', 'history'];

const union = (m) => [...new Set([].concat(...Object.values(m)))];

export const LANGS = [
  { id: 'ar', label: 'عربي' },
  { id: 'en', label: 'لغات' },
];

const track = (id, label, hasLang, subjectsByLang, shared) => {
  const subjects = union(subjectsByLang);
  return { id, label, hasLang, subjectsByLang, shared, subjects, withShared: [...new Set([...subjects, ...shared])] };
};

export const TRACKS = [
  track('bac', 'بكالوريا', false, BAC, SHARED_BAC),
  track('sci-bio', 'علمي علوم', true, SCIENCE['sci-bio'], SHARED),
  track('sci-math', 'علمي رياضة', true, SCIENCE['sci-math'], SHARED),
  track('arts', 'أدبي', false, ARTS, SHARED),
];

// مسارات البكالوريا الأربعة (قرار وزاري ١٥٠/٢٠٢٦). المشترك فوق في SHARED_BAC،
// وكل مسار بيضيف مواده. «missing» = مواد في القرار ولسه مش على الموقع، بنقولها
// للطالب بدل ما نعلّم له حاجة وهمية.
export const BAC_CORE = ['arabic', 'lang1', 'history'];
export const BAC_CORE_MISSING = ['اللغة العربية', 'اللغة الأجنبية الأولى'];
export const BAC_TRACKS = [
  { id: 'bac-life', label: 'الطب وعلوم الحياة', subjects: ['biology', 'chemistry'], missing: [] },
  { id: 'bac-eng', label: 'الهندسة وعلوم الحاسب', subjects: ['math', 'physics', 'programming-ai'], missing: [] },
  { id: 'bac-biz', label: 'الأعمال', subjects: ['math'], missing: ['الاقتصاد'] },
  { id: 'bac-arts', label: 'الآداب والفنون', subjects: ['statistics'], missing: ['الجغرافيا'] },
];

export const TRACK_KEY = 'halha:track2';
export const LANG_KEY = 'halha:lang';
export const trackById = (id) => TRACKS.find((t) => t.id === id) || null;

export const subjectsOfTrack = (id, lang = 'ar') => {
  const t = trackById(id);
  if (!t) return [];
  const byLang = t.subjectsByLang || {};
  return byLang[lang] || byLang.ar || t.subjects || [];
};
