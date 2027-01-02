// الأوراق المخفية: أسئلتها بتتشال من البناء، وصفحاتها بترجّع 404 حتى في الـSSR.
// الصفوف نفسها بتفضل في الداتابيز — ده حجب عرض، مش حذف.
// السبب لكل ورقة مكتوب في fetch-content.mjs جنب القايمة.
export const HIDDEN_PAPERS = new Set([
  // ٢ يناير ٢٠٢٧ (قرار محمد): الجيولوجيا بتفضل جوّه ورقة الأحياء، فالأوراق
  // الـ١٨ بتاعة geo_ch7_* تكرار — بتتشال من العرض والصفوف بتفضل في الداتا.
  'geo_ch7_biology_model_4_2026', 'geo_ch7_biology_model_5_2026',
  'geo_ch7_bio_model1_2026', 'geo_ch7_bio_model2_2026', 'geo_ch7_bio_model3_2026',
  'geo_ch7_bio_model4_2026', 'geo_ch7_bio_model5_2026', 'geo_ch7_bio_model6_2026', 'geo_ch7_bio_model7_2026',
  'geo_ch7_biology_model_2_2026', 'geo_ch7_biology_model_5_2026',
  'geo_ch7_biology_en_model1', 'geo_ch7_biology_en_model2', 'geo_ch7_biology_en_model6', 'geo_ch7_biology_en_model7',
  'geo_ch7_biology_en_2026_first_session',
  'geo_ch7_biology_model_1_2026', 'geo_ch7_biology_model_3_2026',
  'phys-week-4-class-2', 'phys-week-4-home-2',
  'phys-week-5-class-2', 'phys-week-5-home-2',
  'geo_2026_first_session',
  'arabic_2021_r1',
  'arabic_2021_r2',
  'arabic_2023_r2',
  // ٢ يناير ٢٠٢٧ (قرار محمد): نسخة PDF ناقصة (٢٤ سؤال من ٥٥) من نفس ورقة
  // العربي ٢٠٢٦ دور أول — النسخة الكاملة موجودة في arabic_2026_first_session،
  // فالطالب كان بيشوف ورقة ناقصة نصها.
  'arabic_2026_r1',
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
