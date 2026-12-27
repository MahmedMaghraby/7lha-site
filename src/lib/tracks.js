// تلات مسارات: علمي علوم، علمي رياضة، أدبي.
// اللغة مش مسار: كل مادة ليها سلاج عربي وسلاج إنجليزي (biology وbiology_en)،
// فالمسار بيحدد المواد، واللغة سويتش جوّه المسارين العلميين بس.
// أدبي ملهوش سويتش: التاريخ والإحصاء عربي، والإحصاء الإنجليزي أدبي برضه.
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

const union = (m) => [...new Set([].concat(...Object.values(m)))];

export const LANGS = [
  { id: 'ar', label: 'عربي' },
  { id: 'en', label: 'لغات' },
];

export const TRACKS = [
  { id: 'sci-bio', label: 'علمي علوم', hasLang: true, subjectsByLang: SCIENCE['sci-bio'], subjects: union(SCIENCE['sci-bio']) },
  { id: 'sci-math', label: 'علمي رياضة', hasLang: true, subjectsByLang: SCIENCE['sci-math'], subjects: union(SCIENCE['sci-math']) },
  { id: 'arts', label: 'أدبي', hasLang: false, subjectsByLang: ARTS, subjects: union(ARTS) },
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
