// تحديد شكل الرسمة من وصف `graph` العربي نفسه — مش من اتجاه العلاقة.
// القاعدة: الوصف هو الحكم. لو الوصف مش واضح، الشكل `plain` وبيتعلم إنه محتاج رسمة أدق.
const RULES = [
  { kind: 'none',       re: /لا\s*ينطبق|لا يوجد منحنى|مفيش منحنى|توازن عددي/ },
  { kind: 'table',      re: /جدول|قيم متقطعة|أعمدة/ },
  { kind: 'hyperbola',  re: /قطع\s*زائد|هايبربول|hyperbola/ },
  { kind: 'parabola',   re: /قطع\s*مكافئ|بارابول|parabola/ },
  { kind: 'threshold',  re: /عتبة|حد أدنى معين|بعد قيمة معينة ثم/ },
  { kind: 'saturating', re: /يقف عند حد|يشبع|بيتقوّس|بيتقوس|يتقوس|يستوي عند|يقترب من ثابت/ },
  { kind: 'step',       re: /درجة سلم|قفزة|يتغير فجأة|مستوى ثم مستوى/ },
  { kind: 'constant',   re: /خط أفقي|ثابت لا يتغير|موازي للمحور الأفقي/ },
  { kind: 'inverse',    re: /(يتناقص|بيتناقص|يقل).*(ويقترب|ويقل)|علاقة عكسية|يتناسب عكسي|عكسي/ },
  { kind: 'linear',     re: /خط مستقيم.*(نقطة الأصل|يمر بنقطة الأصل|يبدأ من الصفر)/ },
  { kind: 'sine',       re: /جيب|جا\s|sin/ },
  { kind: 'curve',      re: /منحنى|بيتقوس|يتقوس/ },
  { kind: 'linear',     re: /خط مستقيم|طردي|يزيد بانتظام|يتزايد بانتظام/ },
];

export function graphSpec(relation) {
  const text = String(relation?.graph || '').trim();
  if (!text) return { kind: 'plain', needsBetter: true, text };
  for (const r of RULES) if (r.re.test(text)) return { kind: r.kind, needsBetter: false, text };
  return { kind: 'plain', needsBetter: true, text };
}

export const AXIS_LABELS = (rel) => ({
  x: String(rel?.var_a || '').trim(),
  y: String(rel?.var_b || '').trim(),
});
