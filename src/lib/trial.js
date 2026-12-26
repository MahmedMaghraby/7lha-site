// أسئلة التجربة: واحدة من كل مادة أساسية، ثابتة عشان اللي يرجّع الصفحة يشوف نفس التجربة.
// الإجابة والشرح مش بيتحطوا في صفحة التجربة — بيتجابوا من /trial-key.json وقت الإجابة.
import { allQuestions, subjectInfo } from '../data/index.js';

const PICKS = ['biology', 'chemistry', 'physics', 'geology', 'statistics'];

export const trialPicks = () =>
  PICKS.map((sid) => {
    const q = allQuestions().find(
      (x) => x.subject === sid && x.type !== 'essay' && (x.choices || []).filter(Boolean).length >= 3 && (x.steps || []).length
    );
    if (!q) return null;
    return {
      id: q.id,
      subject: subjectInfo(sid).name,
      text: q.text,
      choices: q.choices.filter((c) => c !== null && c !== undefined && String(c).trim() !== ''),
      answer: Number(q.answer),
      solution: (q.steps || []).join('\n\n') || q.final || '',
    };
  }).filter(Boolean);

export const trialQuestions = () => trialPicks().map(({ id, subject, text, choices }) => ({ id, subject, text, choices }));
