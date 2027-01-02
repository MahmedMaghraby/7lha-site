// التقدم على الجهاز. المصدر واحد: أي سؤال اتجاوب في أي مكان في الموقع —
// صفحة السؤال بتكتب solved:<subject>، والتدريب بيكتب halha:p:* / halha:pr:*.
// الدالة بتجمع الاتنين وترجّع اللي موجود فعلًا في الصفحة اللي بتنادي عليها.
const AR = '٠١٢٣٤٥٦٧٨٩';

export const ar = (n) => String(n).replace(/[0-9]/g, (d) => AR[+d]);

export const solved = (known) => {
  let want = null;
  if (known && known.length) {
    want = Object.create(null);
    for (const id of known) want[id] = 1;
  }
  const out = Object.create(null);
  const add = (id) => {
    if (typeof id === 'string' && (!want || want[id])) out[id] = 1;
  };
  try {
    const keys = [];
    for (let i = 0; i < localStorage.length; i += 1) keys.push(localStorage.key(i));
    for (const key of keys) {
      if (!key) continue;
      if (key.indexOf('solved:') === 0) {
        try {
          const arr = JSON.parse(localStorage.getItem(key) || '[]');
          if (Array.isArray(arr)) arr.forEach(add);
        } catch (e) {}
      } else if (key.indexOf('halha:p:') === 0 || key.indexOf('halha:pr:') === 0) {
        try {
          const obj = JSON.parse(localStorage.getItem(key) || 'null');
          if (obj && obj.a && typeof obj.a === 'object') Object.keys(obj.a).forEach(add);
        } catch (e) {}
      }
    }
  } catch (e) {}
  return out;
};

export const track = () => {
  try {
    const v = JSON.parse(localStorage.getItem('halha:track2') || 'null');
    return v && v.id ? v.id : null;
  } catch (e) {
    return null;
  }
};
