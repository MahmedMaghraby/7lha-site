// الأوراق المخفية: أسئلتها بتتشال من البناء، وصفحاتها بترجّع 404 حتى في الـSSR.
// الصفوف نفسها بتفضل في الداتابيز — ده حجب عرض، مش حذف.
// السبب لكل ورقة مكتوب في fetch-content.mjs جنب القايمة.
export const HIDDEN_PAPERS = new Set([
  'phys-week-4-class-2', 'phys-week-4-home-2',
  'phys-week-5-class-2', 'phys-week-5-home-2',
  'geo_2026_first_session',
  'arabic_2021_r1',
  'arabic_2021_r2',
  'arabic_2023_r2',
  'geography_model_1_2026',
  'geography_model_2_2026',
  'history_moe2023_first',
  'math_model1_2026',
  'math_model3_2026',
  // ١ يناير ٢٠٢٧: ٢٨ سؤال عندنا مقابل ٤٢+ في الورقة الرسمية، وإزاحة +1 —
  // كل إجابة مربوطة بالسؤال اللي بعده. الحجب لحد ما الورقة تتعاد بالكامل.
  'history_model_8_2026',
]);

export const isHiddenPaper = (slug) => HIDDEN_PAPERS.has(String(slug || ''));
