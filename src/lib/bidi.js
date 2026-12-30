// عرض النص العربي بمعزل عن المقاطع اللاتينية/الرياضية.
// الجملة عربي، والـbidi بيعيد ترتيب المقطع اللاتيني جوه العربي لو ماعزلناهوش،
// فيطلع `(X)` في آخر السطر و«=» بين طرفين مقلوبين. العزل بيحل ده من غير ما
// يلمس العربي نفسه. المصدر الوحيد للدالة دي: صفحات الأسئلة والتجربة.
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (c) => ESC[c] || c;
// حروف/رموز بتبدأ المقطع الرياضي وتكمّله
// الأرقام العربية الهندية (٠-٩ و۰-۹) والفاصلة العشرية «٫» جزء من المقطع الرياضي.
// قبل كده كانت برّه، فـ«≤ ٢» كان بيتقطع لـ«≤» لوحده و«٢» لوحده، والـ≤ بيفضل
// في العربية فيتعكس شكله (Bidi_Mirrored) — الطالب بيقرا ≥ مكان ≤.
const CORE = /[0-9A-Za-z\u0660-\u0669\u06f0-\u06f9\u066b\u066c\u00b2\u00b3\u00b9\u2070-\u209f+\-*/=^()[\]{}<>·×÷±−≈≤≥∫√∑∏∞πθωΩΔαβγλμσφτν°′″]/;
// علامات بتكمّل المقطع بس مابتبدأهوش (`.` في «4.0»، `:` بعد كلمة عربي)
const SOFT = /[.,:;!%|_&$#@~'’"“”]/;
const SPACE = /[ \t\u00a0]/;
const AR_LETTER = /[\u0621-\u064a]/;
const LATIN_OR_DIGIT = /[A-Za-z0-9]/;
const NEEDS_ISO = /[A-Za-z0-9\u0660-\u0669\u06f0-\u06f9≤≥<>−]/;

// `^` + الرمز اللي بعده، أو `^(...)` بالقوس اللي جواه. مش أس ⇒ null ويفضل زي ما هو.
const readExp = (s, i) => {
  const j = i + 1;
  if (s[j] === '(') {
    let depth = 0;
    let k = j;
    for (; k < s.length; k++) {
      if (s[k] === '(') depth++;
      else if (s[k] === ')' && --depth === 0) { k++; break; }
    }
    if (depth !== 0) return null;
    return { inner: s.slice(j + 1, k - 1), end: k };
  }
  if (/[0-9]/.test(s[j] || '')) {
    let k = j;
    while (k < s.length && /[0-9]/.test(s[k])) k++;
    return { inner: s.slice(j, k), end: k };
  }
  if (/[A-Za-z]/.test(s[j] || '') || AR_LETTER.test(s[j] || '')) return { inner: s[j], end: j + 1 };
  return null;
};

// الأسس + تهريب HTML. مابيلفّش حاجة، عشان بيتنادى جوه مقطع متلفلف أصلًا.
const sup = (s) => {
  let out = '';
  let i = 0;
  while (i < s.length) {
    if (s[i] !== '^') { out += esc(s[i]); i++; continue; }
    const e = readExp(s, i);
    if (!e) { out += '^'; i++; continue; }
    // المسافة جوه الأس بتتضيّق: بحجم ٦٥٪ المسافة العادية بتبان كأنها فجوة
    const inner = e.inner.replace(/ +/g, '\u2009');
    out += '<sup style="white-space:nowrap">' + sup(inner) + '</sup>';
    i = e.end;
  }
  return out;
};

// النص كله: العربي زي ما هو، وكل مقطع لاتيني/رياضي في عزل LTR.
// الأس بيتاخد كوحدة واحدة جوه المقطع، عشان `^(أ+ب)` تفضل أس واحد
// حتى لو اللي جواه عربي.
const mathHtml = (input) => {
  const s = String(input == null ? '' : input);
  let out = '';
  let i = 0;
  while (i < s.length) {
    if (!CORE.test(s[i]) && !(s[i] === '^' && readExp(s, i))) { out += esc(s[i]); i++; continue; }
    let j = i;
    let buf = '';
    while (j < s.length) {
      if (s[j] === '^') {
        const e = readExp(s, j);
        if (e) { buf += s.slice(j, e.end); j = e.end; continue; }
        buf += s[j]; j++; continue;
      }
      if (CORE.test(s[j]) || SOFT.test(s[j])) { buf += s[j]; j++; continue; }
      if (SPACE.test(s[j])) {
        let k = j;
        while (k < s.length && SPACE.test(s[k])) k++;
        if (k < s.length && (CORE.test(s[k]) || SOFT.test(s[k]))) { buf += s.slice(j, k); j = k; continue; }
      }
      break;
    }
    // `=` اللي بين كلمة عربي ومعادلة مش جزء من المعادلة: بيفضل بره الجزيرة
    // عشان يلزق في العربي على اليمين، زي ما القارئ بيتوقع.
    let seg = buf;
    let lead = '';
    while (seg[0] === '=') { lead += '='; seg = seg.slice(1); }
    // وعلامة الترقيم آخر المعادلة مابتكونش جزء منها: بتطلع بره العزل
    let trail = '';
    while (seg.length && /[.,:;!?،؛؟]/.test(seg[seg.length - 1])) { trail = seg[seg.length - 1] + trail; seg = seg.slice(0, -1); }
    out += esc(lead);
    // العزل مش بس للاتيني: أي مقطع فيه رقم هندي أو رمز مقايسة (≤ ≥ < > −) لازم
    // يتعزل LTR، وإلا الرمز بيتعكس شكله جوه الفقرة العربية.
    if (seg) out += NEEDS_ISO.test(seg) ? '<bdi dir="ltr">' + sup(seg) + '</bdi>' : sup(seg);
    out += esc(trail);
    i = j;
  }
  return out;
};
export { mathHtml };

// ── اتجاه النص من النص نفسه، مش من اسم المادة ولا لغتها ──────────────────
// مادة «كيمياء» عربية فيها أسئلة إنجليزية، ولما الحاوية تفضل RTL النص الإنجليزي
// بيطلع مقلوب (علامة الاستفهام في أول السطر). القاعدة: نعدّ الحروف اللاتينية
// والعربية في النص، واللي أكتر هو الاتجاه.
const LATIN_RE = /[A-Za-z]/g;
const ARABIC_RE = /[\u0600-\u06FF]/g;

export const textDir = (value) => {
  const s = String(value == null ? '' : value);
  const latin = (s.match(LATIN_RE) || []).length;
  const arabic = (s.match(ARABIC_RE) || []).length;
  if (!latin && !arabic) return null; // أرقام أو رموز بس: سيبها على اتجاه الصفحة
  return latin > arabic ? 'ltr' : 'rtl';
};

export const dirProps = (value) => {
  const d = textDir(value);
  if (!d) return {};
  return d === 'ltr'
    ? { dir: 'ltr', style: { direction: 'ltr', textAlign: 'left', unicodeBidi: 'isolate' } }
    : { dir: 'rtl', style: { direction: 'rtl', textAlign: 'right', unicodeBidi: 'isolate' } };
};
