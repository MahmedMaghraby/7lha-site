// مسار العربي عربي بالكامل: القوس اللي جواه ترجمة إنجليزية لكلمة عربية بيتشال
// وقت التحميل، مش في الداتابيز — فالتغيير قابل للتراجع بكوميت واحد.
//
// اللي بيتشال: قوس محتواه كلمة إنجليزية أو أكتر (حروف ومسافات وشُرَط بس)،
// كل كلمة فيه ٣ حروف أو أكتر و lowercase أو Capitalized، وفيه حرف متحرك،
// وجاي بعد كلمة عربية. زي: (ulna) (meiosis) (sexual reproduction) (E-commerce).
//
// اللي بيفضل: أي قوس فيه رقم أو رمز أو صيغة أو وحدة، أو أي كلمة فيه قصيرة
// أو كلها كابيتال — (R) (L) (A) (ab) (op) (H₂O) (NaOH) (2 mol) (DNA) (ATP)
// (Ksp) (PbS) (He-Ne) (at STP) (n-type) (emf).
const CAP = /^[A-Z][a-z'-]+$/;
const LOW = /^[a-z][a-z'-]+$/;
const VOWEL = /[aeiou]/;
// رموز إنجليزية قصيرة لازم تفضل زي ما هي حتى لو شكلها كلمة.
const KEEP = new Set(['emf', 'ksp', 'ph', 'stp', 'dna', 'atp', 'rna', 'n-type', 'p-type', 'high', 'low']);

const okWord = (w) => {
  if (w.length < 3 || !(CAP.test(w) || LOW.test(w))) return false;
  // (n-type) رمز، لكن (E-commerce) و(B-lymphocytes) ترجمة: الفرق إن الجزء
  // القصير في الرمز حرف صغير لوحده.
  return !w.split('-').some((seg) => seg.length < 2 && !/^[A-Z]$/.test(seg));
};

export const isEnglishGloss = (inner) => {
  const s = String(inner == null ? '' : inner).trim();
  if (!s || !/^[A-Za-z][A-Za-z' -]*$/.test(s)) return false;
  if (KEEP.has(s.toLowerCase())) return false;
  if (!s.split(/\s+/).every(okWord)) return false;
  return VOWEL.test(s.toLowerCase());
};

// القوس لازم ييجي بعد حرف عربي مباشرة (بمسافة أو من غيرها).
export const stripEnglishGloss = (text) =>
  String(text == null ? '' : text).replace(
    /(?<=[\u0600-\u06FF])\s*\(([^()]{1,80})\)/g,
    (m, inner) => (isEnglishGloss(inner) ? '' : m)
  );

// صيغة العدد بالعربي — دالة واحدة لكل عدّاد في الموقع.
// 1: «سؤال واحد» · 2: مثنى («سؤالان») · 3-10: جمع («6 أسئلة») · 11+: مفرد منصوب («1668 سؤالًا»).
// نفس القاعدة للمادة والباب، والكلمات هي اللي بتتغيّر.
const COUNT_FORMS = {
  'مادة': { one: 'مادة واحدة', two: 'مادتان', few: 'مواد', many: 'مادة' },
  'سؤال': { one: 'سؤال واحد', two: 'سؤالان', few: 'أسئلة', many: 'سؤالًا' },
  'باب': { one: 'باب واحد', two: 'بابان', few: 'أبواب', many: 'بابًا' },
  'فصل': { one: 'فصل واحد', two: 'فصلان', few: 'فصول', many: 'فصلًا' },
  'وحدة': { one: 'وحدة واحدة', two: 'وحدتان', few: 'وحدات', many: 'وحدة' },
};
export const countText = (noun, n) => {
  const f = COUNT_FORMS[noun] || COUNT_FORMS['مادة'];
  const k = Number(n) || 0;
  if (k === 1) return f.one;
  if (k === 2) return f.two;
  if (k >= 3 && k <= 10) return k + ' ' + f.few;
  return k + ' ' + f.many;
};
