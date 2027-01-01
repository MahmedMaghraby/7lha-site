// معرّف ثابت لكل سؤال — مش مبني على الترتيب.
//
// المشكلة: المعرّف القديم كان «slug الورقة + رقم السؤال». أول ما ينزل سؤال في
// نص الورقة، كل اللي بعده بيتزحزح رقمه، وإجابات الطلبة القديمة تتقرا على أسئلة
// تانية. المعرّف ده مبني على محتوى السؤال نفسه، فالتزحزح مايأثرش عليه.
//
// التطبيع مقصود إنه يكون كريم: تصحيح إملائي، همزة، تشكيل، علامة ترقيم، مسافة
// زيادة — كلهم مايغيّروش المعرّف.
import crypto from 'node:crypto';

const TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;
const INVISIBLE = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;
const PUNCT = /[\s.,،؛;:!?؟'"“”‘’«»()\[\]{}<>\-–—_/\\|+=*&^%$#@~`…٫٬]+/g;

export function normalizeQuestionText(t) {
  let s = String(t ?? '');
  s = s.normalize('NFKC');
  s = s.replace(INVISIBLE, '').replace(TASHKEEL, '').replace(/\u0640/g, '');
  s = s.replace(/[إأآٱا]/g, 'ا').replace(/ى/g, 'ي').replace(/ئ/g, 'ي').replace(/ؤ/g, 'و').replace(/ة/g, 'ه');
  s = s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
  s = s.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
  s = s.toLowerCase();
  s = s.replace(PUNCT, ' ');
  return s.replace(/\s+/g, ' ').trim();
}

export function qidOf(paperSlug, text) {
  const norm = normalizeQuestionText(text);
  const h = crypto.createHash('sha1').update(String(paperSlug) + '\u0000' + norm).digest('hex').slice(0, 12);
  return 'q' + h;
}
