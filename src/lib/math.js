// تحويل الأسس (^) وقت العرض + عزل المقاطع اللاتينية في النص العربي.
// الداتا مابتتلمسش: التحويل كله هنا.
// (اتنقل من QuestionBody.astro اللي كان مش مستخدم في أي صفحة.)

export const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (c) => ESC[c] || c;
// حروف/رموز بتبدأ المقطع الرياضي وتكمّله
const CORE = /[0-9A-Za-z\u0660-\u0669\u00b2\u00b3\u00b9\u2070-\u209f+\-*/=^()[\]{}<>·×÷±−≈≤≥∫√∑∏∞πθωΩΔαβγλμσφτν°′″]/;
// علامات بتكمّل المقطع بس مابتبدأهوش (`.` في «4.0»، `:` بعد كلمة عربي)
const SOFT = /[.,:;!%|_&$#@~'’"“”،؛]/;
const SPACE = /[ \t\u00a0]/;
const AR_LETTER = /[\u0621-\u064a]/;
const LATIN_OR_DIGIT = /[A-Za-z0-9]/;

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

// النص كله: العربي زي ما هو، وكل مقطع لاتيني/رياضي في عزل LTR.
// الأس بيتاخد كوحدة واحدة جوه المقطع، عشان `^(أ+ب)` تفضل أس واحد
// حتى لو اللي جواه عربي.
export const mathHtml = (input) => {
  const s = String(input == null ? '' : input);
  let out = '';
  let i = 0;
  // لو المقطع اللي قبله كان عربي (فيه س/ص أو فاصلة عربية) بنكمّل هندي عشان
  // المعادلة الواحدة متبقاش نصها هندي ونصها لاتيني.
  let prevArabic = false;
  while (i < s.length) {
    const startsVar = AR_LETTER.test(s[i]) && !AR_LETTER.test(s[i + 1] || '') && (CORE.test(s[i + 1] || '') || s[i + 1] === '^');
    if (!CORE.test(s[i]) && !(s[i] === '^' && readExp(s, i)) && !startsVar) { out += esc(s[i]); i++; continue; }
    let j = i;
    let buf = '';
    while (j < s.length) {
      if (s[j] === '^') {
        const e = readExp(s, j);
        if (e) { buf += s.slice(j, e.end); j = e.end; continue; }
        buf += s[j]; j++; continue;
      }
      // حرف عربي واحد بين أرقام/رموز = متغير رياضي (س، ص…): بيدخل جوه المقطع
      // عشان المعادلة تفضل وحدة واحدة ومتتقسمش. الكلمة العربية (حرفين ورا
      // بعض) مابتتحطش جوه المقطع.
      if (AR_LETTER.test(s[j]) && !AR_LETTER.test(s[j + 1] || '')
          && (buf.length === 0 || /[0-9\u0660-\u0669+\-*/=^()<>·×÷±−≈≤≥\s]/.test(buf[buf.length - 1]))) {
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
    // المعادلة اللي فيها حرف عربي (س، ص…) بتفضل أرقامها هندية وبتفضل في
    // السياق العربي: تحويلها لاتيني جوه عزل LTR بيقلب ترتيب «٦س − ٣» لـ«63 - س»
    // (شوفناها على اللايف). المعادلة اللاتينية الخالصة بتتحول لاتيني وتتعزل LTR.
    // فاصلة عربية («٢ ، ٢») أو أي حرف عربي = المقطع يفضل في السياق العربي.
    const hasArabic = AR_LETTER.test(buf) || /[،؛؟]/.test(buf) || prevArabic;
    // حارس ضد حلقة لا نهائية: لو المقطع طلع فاضي (بداية بحرف عربي مفرد)
    // بنطبع الحرف ونتقدّم.
    if (!buf) { out += esc(s[i]); i++; continue; }
    let seg = hasArabic ? buf : buf.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));
    let lead = '';
    while (seg[0] === '=') { lead += '='; seg = seg.slice(1); }
    // وعلامة الترقيم آخر المعادلة مابتكونش جزء منها: بتطلع بره العزل
    let trail = '';
    while (seg.length && /[.,:;!?،؛؟]/.test(seg[seg.length - 1])) { trail = seg[seg.length - 1] + trail; seg = seg.slice(0, -1); }
    prevArabic = hasArabic;
    out += esc(lead);
    // عزل صريح: isolate بيمنع الرقم إنه يتزحلق جوّه السطر العربي، وltr بيمنع
    // قلب ترتيب المعادلة. الحروف العربية المتغيرة (س، ص) بتفضل بشكلها الطبيعي.
    if (seg) out += LATIN_OR_DIGIT.test(seg)
      ? '<span dir="ltr" class="math" style="unicode-bidi:isolate">' + sup(seg) + '</span>'
      : sup(seg);
    out += esc(trail);
    i = j;
  }
  return out;
};
