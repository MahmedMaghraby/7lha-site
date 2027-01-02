// مصدر واحد لقايمة «خطتي» على الجهاز.
// نفس المفتاح (halha:todos) بتقراه صفحة «خطتي» وبوكس «خطة النهاردة» في الرئيسية،
// فالتشيك متزامن في الاتنين من غير سيرفر.
export const TODOS_KEY = 'halha:todos';
export const STUDY_KEY = 'halha:study';
export const DISMISS_KEY = 'halha:todos:dismissed';

const readJson = (key, fallback) => {
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null');
    return v == null ? fallback : v;
  } catch (e) {
    return fallback;
  }
};
const writeJson = (key, val) => {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* التخزين مقفول */ }
};

// مفتاح اليوم بالتوقيت المحلي (مش UTC) — عشان «النهاردة» يبقى نهاردته هو.
export const dayKey = (d = new Date()) => {
  const x = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return x.toISOString().slice(0, 10);
};
export const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

export const newId = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// عنصر واحد في القايمة: {id, text, done, src: 'me'|'auto', due: 'YYYY-MM-DD'|null, href, kind}
export const readTodos = () => {
  const a = readJson(TODOS_KEY, []);
  if (!Array.isArray(a)) return [];
  return a
    .filter((t) => t && t.id && typeof t.text === 'string')
    .map((t) => ({ ...t, done: !!t.done, src: t.src === 'auto' ? 'auto' : 'me' }));
};
export const writeTodos = (list) => writeJson(TODOS_KEY, list);

export const addTodo = (text, opts = {}) => {
  const clean = String(text || '').trim();
  if (!clean) return null;
  const item = {
    id: opts.id || newId(),
    text: clean,
    done: false,
    src: opts.src === 'auto' ? 'auto' : 'me',
    due: opts.due || null,
    href: opts.href || '',
    kind: opts.kind || '',
    at: Date.now(),
  };
  const list = readTodos();
  list.push(item);
  writeTodos(list);
  return item;
};

export const patchTodo = (id, patch) => {
  const list = readTodos().map((t) => (t.id === id ? { ...t, ...patch } : t));
  writeTodos(list);
  return list;
};

export const toggleTodo = (id) => {
  const list = readTodos().map((t) => (t.id === id ? { ...t, done: !t.done } : t));
  writeTodos(list);
  return list;
};

export const readDismissed = () => {
  const a = readJson(DISMISS_KEY, []);
  return Array.isArray(a) ? a : [];
};

export const removeTodo = (id) => {
  const list = readTodos();
  const gone = list.find((t) => t.id === id);
  writeTodos(list.filter((t) => t.id !== id));
  // العنصر المتولّد اللي الطالب مسحه مايرجعش لوحده تاني.
  if (gone && gone.src === 'auto') {
    const d = readDismissed();
    if (d.indexOf(id) === -1) { d.push(id); writeJson(DISMISS_KEY, d); }
  }
  return readTodos();
};

// اللي بيتعرض في «خطة النهاردة» في الرئيسية: مهام من غير يوم + مهام يومها النهاردة
// أو اللي فاتت (المتأخرة) + اللي اتشيّك النهاردة عشان يفضل ظاهر مشيّك.
export const todayTasks = (list = readTodos(), today = dayKey()) =>
  list.filter((t) => !t.due || t.due <= today);

// ── «دروسي»: يوم كل مادة + وصلت لحد فين ─────────────────────────────────────
// {days: {subjectId: 0..6}, done: {subjectId: ['lessonKey', ...]}}
export const readStudy = () => {
  const s = readJson(STUDY_KEY, null) || {};
  return {
    days: s.days && typeof s.days === 'object' ? s.days : {},
    done: s.done && typeof s.done === 'object' ? s.done : {},
  };
};
export const writeStudy = (study) => writeJson(STUDY_KEY, {
  days: study.days || {},
  done: study.done || {},
});

export const lessonsOf = (tree, sid) => {
  const chapters = (tree && tree[sid]) || [];
  const out = [];
  chapters.forEach((c) => {
    (c.lessons || []).forEach((l) => {
      out.push({ key: String(l.key), title: l.title || `درس ${l.key}`, href: l.href || '', chapter: c.name, count: l.count || 0 });
    });
  });
  return out;
};

export const doneSet = (study, sid) => new Set((study.done && study.done[sid]) || []);

// ── الخطة الأوتوماتيكية ────────────────────────────────────────────────────
// القاعدة اللي طلبها محمد:
//  • مادة ليها يوم → تاني يوم عليه يحل على اللي خده.
//  • كل أسبوع: حتة صغيرة جديدة (عنوان أو عنوانين، مش درس كامل) + مراجعة صغيرة على اللي فات.
// بترجع عناصر جاهزة بمعرّفات ثابتة، فالتوليد يتكرر من غير تكرار.
export const planAuto = ({ study, tree, subjects, from = new Date(), days = 7 }) => {
  const items = [];
  const wd = (d) => d.getDay();
  for (let i = 0; i < days; i += 1) {
    const date = addDays(from, i);
    const key = dayKey(date);
    const today = wd(date);
    const yesterday = (today + 6) % 7;
    subjects.forEach((s) => {
      const lessons = lessonsOf(tree, s.id);
      if (!lessons.length) return;
      const done = doneSet(study, s.id);
      const fresh = lessons.filter((l) => !done.has(l.key));
      const taken = lessons.filter((l) => done.has(l.key));
      const day = study.days[s.id];

      if (day === today) {
        // الحتة الصغيرة: عنوان أو عنوانين بس من اللي لسه ماخدهومش.
        if (fresh.length) {
          const bit = fresh.slice(0, 2);
          items.push({
            id: `auto:${key}:${s.id}:new`,
            text: `قطعة صغيرة: ${bit.map((l) => l.title).join(' + ')} — ${s.name}`,
            due: key,
            src: 'auto',
            kind: 'new',
            href: bit[0].href,
          });
        }
        // مراجعة صغيرة على اللي فات.
        if (taken.length) {
          const rev = taken.slice(-2);
          items.push({
            id: `auto:${key}:${s.id}:review`,
            text: `مراجعة صغيرة: ${rev.map((l) => l.title).join(' + ')} — ${s.name}`,
            due: key,
            src: 'auto',
            kind: 'review',
            href: rev[0].href,
          });
        }
      }

      if (day === yesterday) {
        // تاني يوم: يحل على اللي خده.
        const last = taken.length ? taken.slice(-2) : [];
        items.push({
          id: `auto:${key}:${s.id}:solve`,
          text: last.length
            ? `حل على اللي خدته امبارح في ${s.name}: ${last.map((l) => l.title).join(' + ')}`
            : `حل على اللي خدته امبارح في ${s.name}`,
          due: key,
          src: 'auto',
          kind: 'solve',
          href: last.length ? last[0].href : (s.href || ''),
        });
      }
    });
  }
  return items;
};

// دمج المتولّد في القايمة من غير تكرار، ومن غير ما نرجّع حاجة الطالب مسحها.
export const mergeAuto = (generated) => {
  const list = readTodos();
  const have = new Set(list.map((t) => t.id));
  const dismissed = new Set(readDismissed());
  const add = generated.filter((g) => !have.has(g.id) && !dismissed.has(g.id));
  if (add.length) writeTodos(list.concat(add));
  return add.length;
};

// كل حاجة الصفحات بتحتاجها عشان «خطة النهاردة» في الرئيسية تفضل متزامنة.
export const MyTasks = {
  TODOS_KEY, STUDY_KEY, dayKey, readTodos, writeTodos, addTodo, patchTodo,
  toggleTodo, removeTodo, todayTasks, readStudy, writeStudy, planAuto, mergeAuto,
};
