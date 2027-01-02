// الهينت: قاعدة واحدة للموقع كله.
//
// مواد «_en» (فيزياء/أحياء/كيمياء/رياضيات إنجليزي) ليها عمودين: hint_en
// وhint_ar. اللي حصل فعلًا إن ٧٦٣ هينت فيزياء إنجليزي اتسلّموا في **hint_ar**،
// فالكود اللي كان بيقرا hint_en لوحده كان بيعرض «الهينت لسه مش متاح» والهينت
// موجود. فالقاعدة بقت: الإنجليزي بيقرا hint_en ولو فاضي hint_ar، والعربي
// بيقرا hint_ar. أي صفحة بتعرض هينت بتقرا q.hint أو q.hintEn بعد التطبيع ده،
// ومش بتفكر في الأعمدة تاني.
export const isEnglishSubject = (sid) => /_en$/.test(String(sid || ''));

export const hintPair = (row, isEn) => {
  const ar = String((row && row.hint_ar) ?? '').trim();
  const en = String((row && row.hint_en) ?? '').trim();
  return isEn
    ? { hint: en || ar, hintEn: en || ar }
    : { hint: ar, hintEn: en };
};
