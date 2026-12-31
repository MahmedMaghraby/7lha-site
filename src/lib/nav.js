// قايمة التنقل الواحدة للموقع: السايدبار والنافبار السفلي بيقروا منها.
// المسارات دي هي مسارات الموقع الحالية، ومفيش مسار جديد بيتخترع هنا.

export const NAV = [
  { id: 'home', href: '/', label: 'الرئيسية', icon: 'M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z' },
  { id: 'subjects', href: '/المواد/', label: 'موادي', icon: 'M4 4.5A2.5 2.5 0 0 1 6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5zM4 17.5h16' },
  { id: 'search', href: '/بحث/', label: 'بحث', icon: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M20 20l-3.6-3.6' },
  { id: 'revision', href: '/مكتبتي/', label: 'مكتبتي', icon: 'M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z' },
  { id: 'progress', href: '/لوحتي/', label: 'حلّها', icon: 'M4 20V11M10 20V4M16 20v-6M22 20H2' },
  { id: 'mistakes', href: '/أخطائي/', label: 'أخطائي', icon: 'M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z' },
  { id: 'saved', href: '/المحفوظات/', label: 'المحفوظات', icon: 'M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z' },
];

// النافبار السفلي: أربعة عناصر بس (زي ما كان)، من نفس القايمة.
export const BOTTOM = ['home', 'subjects', 'revision', 'progress'];

export const bottomNav = () => BOTTOM.map((id) => NAV.find((n) => n.id === id)).filter(Boolean);

// العنصر النشط من المسار الحالي. المسارات عربية وممكن تيجي مشفّرة،
// فبنفكّها قبل المقارنة.
export const activeId = (pathname = '/') => {
  let p = pathname;
  try { p = decodeURIComponent(p); } catch (e) { /* سيبها زي ما هي */ }
  const clean = '/' + p.replace(/^\/+/, '').replace(/\/+$/, '');
  if (clean === '/') return 'home';
  const hit = NAV
    .filter((n) => n.href !== '/')
    .map((n) => ({ id: n.id, href: n.href.replace(/\/+$/, '') }))
    .find((n) => clean === n.href || clean.startsWith(n.href + '/'));
  return hit ? hit.id : '';
};
