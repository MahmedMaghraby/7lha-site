// للبناء السريع وقت المراجعة بس: PREVIEW=1 بيبني عيّنة من صفحات الأسئلة.
// البناء الكامل (من غير المتغير) بيبني كل صفحة سؤال زي ما هي.
export const maybeSample = (list) =>
  process.env.PREVIEW ? list.filter((q, i) => i % 40 === 0) : list;
