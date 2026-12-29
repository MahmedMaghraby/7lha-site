// بوابة الزوار: إيه اللي الزائر الغير مسجل يقدر يفتحه.
//
// محمد طلب إن اللي مش مسجل يشوف صفحة لاندنج واحدة بس، وأول ما يسجل يدخل
// على التطبيق كامل. أي صفحة تانية بتتحوّل على اللاندنج.
// الاستثناءات: القراءة القانونية والدخول/التسجيل (الناس بتقرا الشروط قبل
// ما تسجل)، ولينك السؤال كمان ورا الدخول — ده قرار محمد.
export const GUEST_LANDING = '/';

export const PUBLIC_PATHS = [
  '/',
  '/الخصوصية/',
  '/الشروط/',
  '/تسجيل/',
  '/دخول/',
];

const normalize = (path) => {
  let p = String(path || '/');
  const q = p.search(/[?#]/);
  if (q !== -1) p = p.slice(0, q);
  if (p.charAt(0) !== '/') p = '/' + p;
  if (p.charAt(p.length - 1) !== '/') p += '/';
  return p;
};

export const isPublicPath = (path) => PUBLIC_PATHS.indexOf(normalize(path)) !== -1;
