// تحويل الأسس (^) وقت العرض + عزل المقاطع اللاتينية في النص العربي.
// الداتا مابتتلمسش: التحويل كله هنا.
// (اتنقل من QuestionBody.astro اللي كان مش مستخدم في أي صفحة.)

export const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (c) => ESC[c] || c;
// حروف/رموز بتبدأ المقطع الرياضي وتكمّله
const CORE = /[0-9A-Za-z\u0660-\u0669\u06f0-\u06f9\u066b\u066c\u00b2\u00b3\u00b9\u2070-\u209f+\-*/=^()[\]{}<>·×÷±−≈≤≥∫√∑∏∞πθωΩΔαβγλμσφτν°′″\u2190-\u21ff\u27f0-\u27ff\u2900-\u297f]/;
// علامات بتكمّل المقطع بس مابتبدأهوش (`.` في «4.0»، `:` بعد كلمة عربي)
const SOFT = /[.,:;!%|_&$#@~'’"“”]/;
const SPACE = /[ \t\u00a0]/;
const AR_LETTER = /[\u0621-\u064a]/;
const LATIN_OR_DIGIT = /[A-Za-z0-9]/;
// العزل لازم يشمل رمز المقايسة والأرقام الهندية، وإلا «≤ ٢» بيتعكس شكله في العربية.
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
  if (/[\u0660-\u06690-9]/.test(s[j] || '')) {
    let k = j;
    while (k < s.length && /[\u0660-\u06690-9]/.test(s[k])) k++;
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
    const inner = e.inner.replace(/ +/g, '\u00a0');
    out += '<sup style="white-space:nowrap">' + sup(inner) + '</sup>';
    i = e.end;
  }
  return out;
};

// قوس بيتفتح على عربي ويتقفل على لاتيني (أو العكس) بيتقلب شكله في العربية:
// «(بآخره -ly)» بيطلع «(ly-)». القوس الكامل اللي جواه خليط بيتعزل كوحدة واحدة
// قبل أي معالجة تانية، عشان المتصفح ما يعيدش ترتيب اللي جواه.
// الأقواس العربية بس (مفيش لاتيني جواها) مبتتلمسش خالص.
const MIXED_PAREN = /\(([^()]{1,200})\)/g;
// «لاتيني» هنا معناه أي حاجة مش عربية: حروف لاتينية أو أرقام أو رموز حسابية.
const hasLatin = (t) => /[A-Za-z0-9\u0660-\u0669\u06f0-\u06f9+\-*/=<>×÷√∑π]/.test(t);
const hasArabic = (t) => /[\u0600-\u06FF]/.test(t);

// النص كله: العربي زي ما هو، وكل مقطع لاتيني/رياضي في عزل LTR.
// الأس بيتاخد كوحدة واحدة جوه المقطع، عشان `^(أ+ب)` تفضل أس واحد
// حتى لو اللي جواه عربي.
// قوس فيه خليط عربي + لاتيني: لو سبناه لبناء المقاطع، القوس الفاتح بيدخل جزيرة
// والقافل بيدخل جزيرة تانية، والمتصفح بيقلبهم («adverb (بآخره -ly)» بيطلع
// «(ly-»). فالمجموعة كلها بتطلع زي ما هي جوه bdi dir=rtl، من غير أي عزل جواها.
const mixedParenSplit = (s) => {
  const out = [];
  let last = 0;
  s.replace(MIXED_PAREN, (m, inner, idx) => {
    if (hasLatin(inner) && hasArabic(inner)) {
      if (idx > last) out.push({ t: s.slice(last, idx), mixed: false });
      out.push({ t: m, mixed: true });
      last = idx + m.length;
    }
    return m;
  });
  if (last < s.length) out.push({ t: s.slice(last), mixed: false });
  return out.length ? out : [{ t: s, mixed: false }];
};

export const mathHtml = (input) => {
  const full = String(input == null ? '' : input);
  const segs = mixedParenSplit(full);
  if (segs.length > 1 || (segs[0] && segs[0].mixed)) {
    return segs.map((g) => g.mixed
      ? '<bdi dir="rtl">' + esc(g.t) + '</bdi>'
      : mathHtmlPlain(g.t)).join('');
  }
  return mathHtmlPlain(full);
};

const mathHtmlPlain = (input) => {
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
    if (seg) out += NEEDS_ISO.test(seg) ? '<bdi dir="ltr">' + sup(seg) + '</bdi>' : sup(seg);
    out += esc(trail);
    i = j;
  }
  return out;
};

// نجمة مزدوجة = تخين. النجمة المفردة بتتساب زي ما هي (بتستخدم كعلامة تانية)،
// و`**` غير متزاوجة في نفس السطر بتفضل نص عادي زي ما الطالب شايفها دلوقتي.
const BOLD = /\*\*(?=\S)([^\n*]*?[^\s*])\*\*/g;
export const mdHtml = (input) => mathHtml(input).replace(BOLD, '<strong>$1</strong>');
