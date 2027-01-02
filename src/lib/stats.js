// Client-side calls to the Supabase project that holds the crowd numbers.
//
// Everything here is optional: with no PUBLIC_SUPABASE_URL/PUBLIC_SUPABASE_ANON_KEY
// at build time the functions are no-ops and the UI hides itself, so the site
// works exactly the same without the database.

import { SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase-public.js';
import { tfetch } from './net.js';

const URL_BASE = (import.meta.env.PUBLIC_SUPABASE_URL || SUPABASE_URL || '').replace(/\/$/, '');
const KEY = import.meta.env.PUBLIC_SUPABASE_ANON_KEY || SUPABASE_ANON_KEY || '';

export const statsEnabled = () => Boolean(URL_BASE && KEY);

const headers = (extra = {}) => ({
  apikey: KEY,
  Authorization: `Bearer ${KEY}`,
  'Content-Type': 'application/json',
  ...extra,
});

const idCache = new Map();

// A centre or teacher hands out a code; a visitor arriving with ?ref=CODE has it
// kept in this browser until they answer a question, and it travels on the
// attempt row. No account, no name: the browser is the only identity there is.
//
// First code wins. A second code arriving later in the same browser changes
// nothing, because an automatic last-one-wins rule would let one centre take
// another's students simply by handing out a link to students who already have
// one. Moving a browser is a deliberate act, recorded in attribution_overrides.
export const REF_KEY = 'halha:ref';

export const normalizeRef = (value) => String(value ?? '')
  .trim()
  .toLowerCase()
  .replace(/[^a-z0-9._-]/g, '')
  .slice(0, 40);

export const readRef = () => {
  try {
    return normalizeRef(localStorage.getItem(REF_KEY)) || null;
  } catch (e) {
    return null;
  }
};

export const captureRefFromUrl = (search) => {
  try {
    if (readRef()) return readRef();
    const q = new URLSearchParams(search === undefined ? window.location.search : search);
    const code = normalizeRef(q.get('c') || q.get('ref'));
    if (!code) return null;
    localStorage.setItem(REF_KEY, code);
    return code;
  } catch (e) {
    return null;
  }
};

export const uuidFor = async (externalId) => {
  if (!statsEnabled() || !externalId) return null;
  if (idCache.has(externalId)) return idCache.get(externalId);
  try {
    const res = await tfetch(`${URL_BASE}/rest/v1/questions?select=id&external_id=eq.${encodeURIComponent(externalId)}&limit=1`, { headers: headers() });
    if (!res.ok) return null;
    const rows = await res.json();
    const id = rows[0] ? rows[0].id : null;
    if (id) idCache.set(externalId, id);
    return id;
  } catch (e) {
    return null;
  }
};

// عدّاد الأسئلة المحلولة في اليوم — للزائر ولما النت يقطع. الرقم الحقيقي
// بييجي من جدول attempts، وده بديل محلي بيمشي لوحده.
export const bumpDay = () => {
  try {
    const d = new Date();
    const k = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    const m = JSON.parse(localStorage.getItem('halha:dayc') || '{}') || {};
    m[k] = (Number(m[k]) || 0) + 1;
    const keys = Object.keys(m).sort();
    while (keys.length > 60) delete m[keys.shift()];
    localStorage.setItem('halha:dayc', JSON.stringify(m));
  } catch (e) { /* مقفول */ }
};

// صاحب الحساب (لو داخل). بنقراه من الجلسة المحفوظة بدل ما نستورد auth هنا
// عشان مفيش دورة استيراد بين الملفين.
export const userId = () => {
  try {
    const s = JSON.parse(localStorage.getItem('halha:session') || 'null');
    return (s && s.user && s.user.id) || null;
  } catch (e) {
    return null;
  }
};

export const userKey = () => {
  try {
    let k = localStorage.getItem('halha:user');
    if (!k) {
      k = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
      localStorage.setItem('halha:user', k);
    }
    return k;
  } catch (e) {
    return 'anon';
  }
};

// ── الإجابة اللي مش بتتحفظ ────────────────────────────────────────────────
// الكتابة كانت بتفشل في صمت: لو RLS رفضت أو النت قطع، الطالب بيشوف رقم ناقص
// كأنه الحقيقة. فبقى لكل إجابة نتيجة واضحة (true/false)، والفاشلة بتستنى على
// الجهاز لحد ما النت يرجع. المفتاح external_id مش الـuuid، لأن الـuuid بيتجاب
// من الشبكة — ولو الشبكة هي المشكلة، مفيش uuid يتخزن.
export const PENDING_KEY = 'halha:pending-attempts';
const PENDING_MAX = 500;

const readPending = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(PENDING_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch (e) {
    return [];
  }
};
const writePending = (list) => {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(list.slice(-PENDING_MAX)));
  } catch (e) {}
};

export const pendingAttemptCount = () => readPending().length;

const queueAttempt = (externalId, chosen, isCorrect) => {
  const list = readPending();
  const key = `${externalId}|${chosen}`;
  if (list.some((x) => `${x.external_id}|${x.chosen}` === key)) return;
  list.push({ external_id: externalId, chosen, is_correct: !!isCorrect, ts: Date.now() });
  writePending(list);
};

const sendAttempt = async (id, chosen, isCorrect) => {
  const payload = { question_id: id, user_key: userKey(), user_id: userId(), chosen_choice: chosen === null || chosen === undefined ? null : 'abcd'[Number(chosen)] || null, is_correct: !!isCorrect, referral_code: readRef() };
  try {
    const res = await tfetch(`${URL_BASE}/rest/v1/attempts`, {
      method: 'POST',
      headers: headers({ Prefer: 'return=minimal' }),
      // the shares view counts by option letter (a-d), not by index
      // referral_code is whatever code this browser first arrived with, or null.
      // A code the table does not know is still recorded: a typo'd code is a fact
      // about a visit, and the only way anyone ever sees a centre handing out a
      // wrong one.
      body: JSON.stringify(payload),
    });
    if (res.ok) return true;
    // If the referral_code column is not in the table yet, the insert is rejected
    // for the whole row and the student's answer is lost. So a rejected write is
    // retried without the column: a lost attribution is a missing number, a lost
    // attempt is a broken site.
    const { referral_code: _drop, user_id: _dropOwner, ...base } = payload;
    const retry = await tfetch(`${URL_BASE}/rest/v1/attempts`, {
      method: 'POST',
      headers: headers({ Prefer: 'return=minimal' }),
      body: JSON.stringify(base),
    });
    return retry.ok;
  } catch (e) {
    return false;
  }
};

// true = the answer is in the database. false = it is on this device, waiting.
export const postAttempt = async (externalId, chosen, isCorrect) => {
  if (!statsEnabled() || !externalId) return false;
  const id = await uuidFor(externalId);
  if (!id) {
    queueAttempt(externalId, chosen, isCorrect);
    return false;
  }
  const ok = await sendAttempt(id, chosen, isCorrect);
  if (!ok) queueAttempt(externalId, chosen, isCorrect);
  return ok;
};

// Send what is waiting. Called when the page opens and when the browser comes
// back online, so a student who walked out of wifi does not have to do anything.
export const flushPendingAttempts = async () => {
  if (!statsEnabled()) return 0;
  const list = readPending();
  if (!list.length) return 0;
  const kept = [];
  let sent = 0;
  for (const item of list) {
    const id = await uuidFor(item.external_id);
    if (!id) {
      kept.push(item);
      continue;
    }
    const ok = await sendAttempt(id, item.chosen, item.is_correct);
    if (ok) sent += 1;
    else kept.push(item);
  }
  writePending(kept);
  return sent;
};

export const postReport = async (externalId, reason, note) => {
  if (!statsEnabled()) return false;
  const id = await uuidFor(externalId);
  if (!id) return false;
  try {
    const res = await tfetch(`${URL_BASE}/rest/v1/reports`, {
      method: 'POST',
      headers: headers({ Prefer: 'return=minimal' }),
      body: JSON.stringify({ question_id: id, reason, note: note || null, user_key: userKey(), user_id: userId() }),
    });
    return res.ok;
  } catch (e) {
    return false;
  }
};

export const fetchStats = async (externalId) => {
  if (!statsEnabled()) return null;
  const id = await uuidFor(externalId);
  if (!id) return null;
  try {
    const [totals, shares] = await Promise.all([
      tfetch(`${URL_BASE}/rest/v1/question_stats?select=*&question_id=eq.${id}`, { headers: headers() }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
      tfetch(`${URL_BASE}/rest/v1/question_option_shares?select=chosen_choice,n&question_id=eq.${id}`, { headers: headers() }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
    ]);
    let row = totals[0] || null;
    let shareRows = shares;
    // الـviews دول فوق attempts. لو الجدول اتقفل قدام الزائر، الـRPC المجمّع
    // بيرجّع نفس الأرقام (أعداد بس) من غير أي بيانات طالب.
    if (!row) {
      try {
        const res = await tfetch(`${URL_BASE}/rest/v1/rpc/get_question_stats`, {
          method: 'POST',
          headers: headers(),
          body: JSON.stringify({ p_question_id: id }),
        });
        if (res.ok) {
          const j = await res.json();
          if (j) {
            row = { attempts: j.attempts, correct: j.correct, correct_pct: j.correct_pct };
            shareRows = (j.shares || []).map((x) => ({ chosen_choice: x.choice, n: x.n }));
          }
        }
      } catch (e) { /* مفيش RPC؟ نرجع للـview زي ما كنا */ }
    }
    if (!row) return null;
    return {
      attempts: Number(row.attempts || 0),
      right_pct: Number(row.correct_pct ?? (row.attempts ? (row.correct / row.attempts) * 100 : 0)),
      shares: shareRows.map((s) => ({ choice: String(s.chosen_choice), n: Number(s.n || 0) })),
    };
  } catch (e) {
    return null;
  }
};
