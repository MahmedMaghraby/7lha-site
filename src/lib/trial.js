// أسئلة التجربة: خمسة ثابتة — ٣ من مواد عربية و٢ من مواد إنجليزي.
// كل سؤال بلغة مادته بالكامل: النص والخيارات والشرح.
// الإجابة والشرح مش بيتحطوا في صفحة التجربة — بيتجابوا من /trial-key.json وقت الإجابة.
import { allQuestions, subjectInfo } from '../data/index.js';
import { isEnglishSubject } from './subject-lang.js';
import { qForClient } from './qa.js';
import { figureExists } from './site.js';

// سؤال واحد من كل مادة من الخمس مواد الأساسية — مش خمسة من مادتين.
const PICKS = [
  { sid: 'biology', lang: 'ar' },
  { sid: 'physics', lang: 'ar' },
  { sid: 'chemistry', lang: 'ar' },
  { sid: 'arabic', lang: 'ar' },
  { sid: 'lang1', lang: 'en' },
];

// كلمة لاتينية من ٣ حروف أو أكتر = ترجمة أو شرح إنجليزي جوه سؤال عربي.
// الرموز والوحدات (R، L، cm، ρ) حرف أو حرفين، فمش بتتحسب.

// سؤال بيقول «الشكل» أو «figure» ومفيش صورة موجودة = سؤال ناقص، مش يتحط في التجربة.
const FIG_RE = /الشكل|شكل\b|figure|diagram/i;
const imgOf = (q) => {
  const img = q.img || q.image || '';
  return figureExists(img) ? img : '';
};
const badFigure = (q) => FIG_RE.test(String(q.text || '')) && !imgOf(q);
const altOf = (q) => String(q.imgAlt || q.image_alt || '').trim();

const latinWords = (t) => (String(t).match(/[A-Za-z]{3,}/g) || []).length;

const score = (q) => latinWords(q.text) + latinWords((q.choices || []).join(' ')) + latinWords((q.steps || []).join(' '));

const pickOf = ({ sid, lang }) => {
  const cands = allQuestions().filter(
    (x) =>
      x.subject === sid &&
      x.type !== 'essay' &&
      (x.choices || []).filter(Boolean).length >= 3 &&
      (x.steps || []).length &&
      // التجربة من أوراق الامتحانات والنماذج بس — تدريبات الكتاب المدرسي مرفوضة هنا.
      x.paper && !/book/i.test(String(x.paper)) &&
      (lang === 'ar' ? true : String(x.solutionEn || '').trim().length > 0) &&
      !badFigure(x)
  );
  if (!cands.length) return null;
  // التجربة أول انطباع: نفضّل سؤال من غير صورة، ولو مفيش، صورة موجودة ومتأكد منها.
  const noImg = cands.filter((x) => !imgOf(x));
  const pool = noImg.length ? noImg : cands;
  // أقصر سؤال = أسهل وأسرع للطالب الجديد. لو النصين قريبين في الطول،
  // نختار الأنضف من الكلمات الإنجليزية (مهم في الأسئلة العربية).
  const q = pool.reduce((best, x) => {
    const d = String(x.text || '').length - String(best.text || '').length;
    if (d < -20) return x;
    if (d > 20) return best;
    return score(x) < score(best) ? x : best;
  });
  const name = subjectInfo(sid).name;
  return {
    id: q.id,
    lang,
    subject: lang === 'en' ? `${name} · English` : name,
    text: q.text,
    choices: q.choices.filter((c) => c !== null && c !== undefined && String(c).trim() !== ''),
    image: imgOf(q),
    imageAlt: altOf(q),
    answer: Number(q.answer),
    solution: lang === 'en' ? String(q.solutionEn || '').trim() : (q.steps || []).join('\n\n') || q.final || '',
  };
};

export const trialPicks = () => PICKS.map(pickOf).filter(Boolean);

export const trialQuestions = () =>
  trialPicks().map(({ id, lang, subject, text, choices }) => ({ id, lang, subject, text, choices }));

// مجموعة التجربة حسب اختيار الزائر: مسار + لغة.
// الخمسة من أول باب في أول مادة في المسار، مش عشوائي من المادة كلها.
import { allSubjects, allQuestions as _allQ, subjectInfo as _si, chaptersOf as _chaptersOf } from '../data/index.js';
import { TRACKS } from './tracks.js';

const isEnSubject = (sid) => isEnglishSubject(sid);

const shape = (q, sid) => {
  const c = qForClient(q);
  const lang = isEnSubject(sid) ? 'en' : 'ar';
  const name = _si(sid).name;
  return {
    id: c.id,
    lang,
    subject: lang === 'en' ? `${name} · English` : name,
    text: c.text,
    choices: c.choices,
    image: c.image || '',
    imageAlt: c.imageAlt || '',
    answer: Number(c.answer),
    solution: lang === 'en' ? String(c.solutionEn || '').trim() : c.solution || '',
  };
};

export const trialSet = (trackId, lang) => {
  const track = TRACKS.find((t) => t.id === trackId);
  if (!track) return { questions: [], key: {} };
  const want = lang === 'en' ? 'en' : 'ar';
  const rawSids = track.withShared || track.subjects || [];
  const sids = (Array.isArray(rawSids) ? rawSids : []).filter((sid) => (want === 'en' ? isEnSubject(sid) : !isEnSubject(sid)));
  for (const sid of sids) {
    const chs = (_chaptersOf(sid) || []).slice().sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
    for (const ch of chs) {
      const qs = _allQ().filter(
        (q) =>
          q.subject === sid &&
          q.ch === ch.id &&
          q.type !== 'essay' &&
          (q.choices || []).filter(Boolean).length >= 3 &&
          (q.steps || []).length &&
          (want === 'en' ? String(q.solutionEn || '').trim().length > 0 : true) &&
          !badFigure(q)
      );
      if (qs.length >= 5) {
        const noImg = qs.filter((q) => !imgOf(q));
        const pool = noImg.length >= 5 ? noImg : qs;
        const five = pool.slice(0, 5).map((q) => shape(q, sid));
        const key = {};
        for (const q of five) key[q.id] = { a: q.answer, s: q.solution };
        return { questions: five.map(({ answer, solution, ...rest }) => rest), key, subject: sid, chapter: ch.name || '' };
      }
    }
  }
  return { questions: [], key: {} };
};

export const trialAll = () => {
  const out = {};
  for (const t of TRACKS) for (const lang of ['ar', 'en']) {
    const set = trialSet(t.id, lang);
    if (set.questions.length) out[`${t.id}|${lang}`] = set;
  }
  return out;
};
