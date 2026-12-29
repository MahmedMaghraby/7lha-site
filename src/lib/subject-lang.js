// هل المادة بتتدرّس بالإنجليزي؟ ده اللي بيحدد لغة الشرح والتلميح، واتجاه
// الصفحة، وشكل الأرقام، وكلمات العدّاد.
//
// القاعدة إن السلاج بينتهي بـ _en (biology_en، physics_bac2_en…)، لكن مواد
// اللغة الإنجليزية نفسها اتسمّت lang1 و english_l1_bac2. من غير السطر ده
// الصفحة كانت بتحسبهم مواد عربي، فبتعرض بلوك الشرح العربي — واللي في أسئلة
// الإنجليزي معناه إن الطالب يشوف «الإجابة النموذجية» من عمود final_answer
// بدل الشرح الإنجليزي الموجود أصلاً في solution_en.
const ENGLISH_SUBJECTS = new Set(['lang1', 'english_l1_bac2']);

export const isEnglishSubject = (sid) => {
  const id = String(sid || '');
  return /_en$/.test(id) || ENGLISH_SUBJECTS.has(id);
};
