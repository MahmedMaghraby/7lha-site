// السؤال بالشكل اللي المكوّن التفاعلي بياخده. الحقول المولّدة في content.auto.js
// فيها اللي الصفحة محتاجاه وبس — مفيش تمرير لصف كامل.
import { figureExists } from './site.js';

export const qForClient = (q) => {
  const img = q.img || q.image || '';
  const choices = (q.choices || []).filter((c) => c !== null && c !== undefined && String(c).trim() !== '');
  return {
    id: q.id,
    no: q.qno,
    // الدرجة الكاملة للسؤال — محتاجة في تقييم الطالب لنفسه في المقالي
    marks: Number(q.marks) || 0,
    type: q.type || 'mcq',
    text: q.text,
    choices,
    answer: q.answer,
    hint: q.hint || '',
    solutionEn: q.solutionEn || '',
    hintEn: q.hintEn || '',
    solution: (q.steps && q.steps.length ? q.steps.join('\n\n') : '') || q.final || '',
    // الإجابة النهائية في بلوك لوحدها تحت الخطوات — نفسها في كل الصفحات
    finalAnswer: q.final || '',
    image: figureExists(img) ? img : '',
    imageAlt: q.imgAlt || q.image_alt || '',
    lesson: q.lesson || null,
    // ورقة السؤال: بتحتاجها شجرة الإنجليزي عشان البارت يفتح أسئلته هو بس
    paper: q.paper || '',
    // سبب الخلاف لو السؤال معلَّم — بيتعرض كعلامة صغيرة مع التولتيب.
    flag: q.flag || '',
    note: q.note || '',
    // نسب الطلاب: null لو السؤال لسه مالوش محاولات كفاية (الحد الأدنى في الواجهة).
    stats: q.stats || null,
  };
};
