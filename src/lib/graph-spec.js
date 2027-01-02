// شكل الرسمة بييجي جاهز من الداتا (`graph_shape` بالعربي).
// ممنوع نستنتجه من `direction` — الاتجاه بيدّي ٤ أشكال بس، والوصف بيدّي ١٣.
const SHAPE_MAP = {
  'خط مستقيم من نقطة الأصل':            { kind: 'linear_origin',        needsBetter: false },
  'قطع زائد':                            { kind: 'hyperbola',            needsBetter: false },
  'منحنى عكسي متناقص بيقترب من الصفر':  { kind: 'inverse_decreasing',   needsBetter: false },
  'لا يوجد منحنى':                       { kind: 'none',                 needsBetter: false },
  'ثابت':                                { kind: 'constant',             needsBetter: false },
  'جيب':                                 { kind: 'sine',                 needsBetter: false },
  'خط مستقيم صاعد (لا يمر بنقطة الأصل)': { kind: 'linear_offset',        needsBetter: false },
  'خط مستقيم نازل (لا يمر بنقطة الأصل)': { kind: 'linear_decreasing',    needsBetter: false },
  'منحنى بقمة (رنين)':                   { kind: 'resonance_peak',       needsBetter: false },
  'عتبة ثم زيادة خطية':                  { kind: 'threshold',            needsBetter: false },
  'بيتقوّس ويقف عند حد':                 { kind: 'saturating',           needsBetter: false },
  'منحنى أُسّي صاعد':                    { kind: 'exponential_rising',   needsBetter: false },
  'قطع مكافئ':                           { kind: 'parabola',             needsBetter: false },
  'منحنى عام':                           { kind: 'curve',                needsBetter: true  },
};

// احتياطي: لو علاقة جديدة وصلت من غير graph_shape.
const FALLBACK = [
  [/لا\s*ينطبق|لا يوجد منحنى/, 'none'],
  [/قطع\s*زائد/, 'hyperbola'],
  [/قطع\s*مكافئ/, 'parabola'],
  [/عتبة/, 'threshold'],
  [/يقف عند حد|بيتقوّس|يشبع/, 'saturating'],
  [/خط أفقي|ثابت/, 'constant'],
  [/جيب/, 'sine'],
  [/يتناقص.*يقترب/, 'inverse_decreasing'],
  [/منحنى/, 'curve'],
  [/خط مستقيم/, 'linear_origin'],
];

export function graphSpec(relation) {
  const shape = String(relation?.graph_shape || '').trim();
  const text = String(relation?.graph || '').trim();
  if (SHAPE_MAP[shape]) return { ...SHAPE_MAP[shape], text, shape };
  for (const [re, kind] of FALLBACK) {
    if (re.test(text)) return { kind, needsBetter: kind === 'curve', text, shape: shape || null };
  }
  return { kind: 'none', needsBetter: true, text, shape: shape || null };
}

export const axisLabels = (rel) => ({
  x: String(rel?.var_a || '').trim(),
  y: String(rel?.var_b || '').trim(),
});
