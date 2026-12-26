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
