// Everything a student does is kept in this browser. These helpers are the only
// place that touches localStorage, so the keys and shapes stay in one spot.

export const K = {
  saved: 'halha:saved',
  attempts: 'halha:attempts',
  srs: 'halha:srs',
  clearedAt: 'halha:clearedAt',
  practice: (sid, ch) => `halha:pr:${sid}:${ch}`,
};

export const readJSON = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const v = JSON.parse(raw);
    return v === null || v === undefined ? fallback : v;
  } catch (e) {
    return fallback;
  }
};

export const writeJSON = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
};

/* ---------- bookmarks ---------- */

export const savedIds = () => {
  const a = readJSON(K.saved, []);
  return Array.isArray(a) ? a : [];
};

export const isSaved = (id) => savedIds().indexOf(id) > -1;

export const toggleSaved = (id) => {
  const list = savedIds();
  const next = list.indexOf(id) > -1 ? list.filter((x) => x !== id) : [...list, id];
  writeJSON(K.saved, next);
  return next.indexOf(id) > -1;
};

/* ---------- attempts, for the analysis page and the crowd numbers ---------- */

export const ATTEMPT_CAP = 1500;

// q: { id, subject, ch }
// score: 1 right, 0.5 partly right (essay self-grade), 0 wrong
export const logAttempt = (q, score) => {
  if (typeof window !== 'undefined') {
    import('./stats.js').then((m) => m.postAttempt(q.id, q.chosen ?? null, score >= 1)).catch(() => {});
  }
  const list = readJSON(K.attempts, []);
  const arr = Array.isArray(list) ? list : [];
  arr.push({ id: q.id, sid: q.subject, ch: q.ch, s: score, t: Date.now() });
  writeJSON(K.attempts, arr.slice(-ATTEMPT_CAP));
};

export const attempts = () => {
  const a = readJSON(K.attempts, []);
  return Array.isArray(a) ? a : [];
};

// Strongest and weakest chapter, with the numbers behind them.
export const chapterScores = () => {
  const by = {};
  for (const a of attempts()) {
    const key = `${a.sid}:${a.ch}`;
    const row = by[key] || (by[key] = { sid: a.sid, ch: a.ch, n: 0, sum: 0 });
    row.n += 1;
    row.sum += typeof a.s === 'number' ? a.s : a.ok ? 1 : 0;
  }
  return Object.values(by).map((r) => ({ ...r, pct: r.n ? Math.round((r.sum / r.n) * 100) : 0 }));
};

/* ---------- spaced repetition ---------- */

const WEEK = 7 * 24 * 60 * 60 * 1000;

export const srsAll = () => {
  const v = readJSON(K.srs, {});
  return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
};

// A question that was missed comes back about a week later.
export const markWrong = (id) => {
  const all = srsAll();
  const prev = all[id] || { n: 0 };
  all[id] = { due: Date.now() + WEEK, n: (prev.n || 0) + 1 };
  writeJSON(K.srs, all);
};

export const markRight = (id) => {
  const all = srsAll();
  if (all[id]) { delete all[id]; writeJSON(K.srs, all); }
};

export const dueIds = () => {
  const now = Date.now();
  const all = srsAll();
  return Object.keys(all).filter((id) => (all[id].due || 0) <= now);
};

export const dueSoonIds = () => {
  const now = Date.now();
  const all = srsAll();
  return Object.keys(all).filter((id) => (all[id].due || 0) > now);
};
