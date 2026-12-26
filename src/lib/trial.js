// أسئلة التجربة: خمسة ثابتة — ٣ من مواد عربية و٢ من مواد إنجليزي.
// كل سؤال بلغة مادته بالكامل: النص والخيارات والشرح.
// الإجابة والشرح مش بيتحطوا في صفحة التجربة — بيتجابوا من /trial-key.json وقت الإجابة.
import { allQuestions, subjectInfo } from '../data/index.js';

const PICKS = [
  { sid: 'biology', lang: 'ar' },
  { sid: 'chemistry', lang: 'ar' },
  { sid: 'physics', lang: 'ar' },
  { sid: 'biology_en', lang: 'en' },
  { sid: 'physics_en', lang: 'en' },
];

// كلمة لاتينية من ٣ حروف أو أكتر = ترجمة أو شرح إنجليزي جوه سؤال عربي.
// الرموز والوحدات (R، L، cm، ρ) حرف أو حرفين، فمش بتتحسب.
const latinWords = (t) => (String(t).match(/[A-Za-z]{3,}/g) || []).length;

const score = (q) => latinWords(q.text) + latinWords((q.choices || []).join(' ')) + latinWords((q.steps || []).join(' '));

const pickOf = ({ sid, lang }) => {
  const cands = allQuestions().filter(
    (x) =>
      x.subject === sid &&
      x.type !== 'essay' &&
      (x.choices || []).filter(Boolean).length >= 3 &&
      (x.steps || []).length &&
      (lang === 'ar' ? true : String(x.solutionEn || '').trim().length > 0)
  );
  if (!cands.length) return null;
  // العربي: أنضف سؤال من أي كلمة إنجليزي. الإنجليزي: الأول.
  const q = lang === 'ar' ? cands.reduce((best, x) => (score(x) < score(best) ? x : best)) : cands[0];
  const name = subjectInfo(sid).name;
  return {
    id: q.id,
    lang,
    subject: lang === 'en' ? `${name} · English` : name,
    text: q.text,
    choices: q.choices.filter((c) => c !== null && c !== undefined && String(c).trim() !== ''),
    answer: Number(q.answer),
    solution: lang === 'en' ? String(q.solutionEn || '').trim() : (q.steps || []).join('\n\n') || q.final || '',
  };
};

export const trialPicks = () => PICKS.map(pickOf).filter(Boolean);

export const trialQuestions = () =>
  trialPicks().map(({ id, lang, subject, text, choices }) => ({ id, lang, subject, text, choices }));
