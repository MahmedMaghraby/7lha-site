// المسارات الخمسة، من الداتا نفسها.
// اللغة مش مسار: كل مادة إنجليزي ليها سلاج لوحده (biology وbiology_en)،
// فالمسار بيحدد مجموعة المواد اللي الطالب بيشوفها.
export const TRACKS = [
  { id: 'sci-bio',  label: 'علمي علوم',  lang: 'عربي',           subjects: ['biology', 'chemistry', 'physics', 'geology'] },
  { id: 'sci-math', label: 'علمي رياضة', lang: 'عربي',           subjects: ['math', 'chemistry', 'physics'] },
  { id: 'sci-en',   label: 'علمي',       lang: 'لغات',           subjects: ['biology_en', 'chemistry_en', 'physics_en', 'math_en', 'statistics_en'] },
  { id: 'arts',     label: 'أدبي',       lang: 'عربي',           subjects: ['history', 'statistics'] },
  { id: 'bac',      label: 'بكالوريا',   lang: 'عربي وإنجليزي',  subjects: ['programming-ai', 'programming-ai_en', 'physics_bac2_en'] },
];

export const TRACK_KEY = 'halha:track2';
export const trackById = (id) => TRACKS.find((t) => t.id === id) || null;
export const subjectsOfTrack = (id) => (trackById(id) || { subjects: [] }).subjects;
