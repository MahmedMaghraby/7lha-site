// Client-side calls to the Supabase project that holds the crowd numbers.
//
// Everything here is optional: with no PUBLIC_SUPABASE_URL/PUBLIC_SUPABASE_ANON_KEY
// at build time the functions are no-ops and the UI hides itself, so the site
// works exactly the same without the database.

import { SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase-public.js';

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
    const code = normalizeRef(new URLSearchParams(search === undefined ? window.location.search : search).get('ref'));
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
    const res = await fetch(`${URL_BASE}/rest/v1/questions?select=id&external_id=eq.${encodeURIComponent(externalId)}&limit=1`, { headers: headers() });
    if (!res.ok) return null;
    const rows = await res.json();
    const id = rows[0] ? rows[0].id : null;
    if (id) idCache.set(externalId, id);
    return id;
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

export const postAttempt = async (externalId, chosen, isCorrect) => {
  if (!statsEnabled()) return;
  const id = await uuidFor(externalId);
  if (!id) return;
  const payload = { question_id: id, user_key: userKey(), chosen_choice: chosen === null || chosen === undefined ? null : 'abcd'[Number(chosen)] || null, is_correct: !!isCorrect, referral_code: readRef() };
  try {
    const res = await fetch(`${URL_BASE}/rest/v1/attempts`, {
      method: 'POST',
      headers: headers({ Prefer: 'return=minimal' }),
      // the shares view counts by option letter (a-d), not by index
      // referral_code is whatever code this browser first arrived with, or null.
      // A code the table does not know is still recorded: a typo'd code is a fact
      // about a visit, and the only way anyone ever sees a centre handing out a
      // wrong one.
      body: JSON.stringify(payload),
    });
    // If the referral_code column is not in the table yet, the insert is rejected
    // for the whole row and the student's answer is lost. So a rejected write is
    // retried without the column: a lost attribution is a missing number, a lost
    // attempt is a broken site.
    if (!res.ok) {
      const { referral_code: _drop, ...base } = payload;
      await fetch(`${URL_BASE}/rest/v1/attempts`, {
        method: 'POST',
        headers: headers({ Prefer: 'return=minimal' }),
        body: JSON.stringify(base),
      });
    }
  } catch (e) {}
};

export const postReport = async (externalId, reason, note) => {
  if (!statsEnabled()) return false;
  const id = await uuidFor(externalId);
  if (!id) return false;
  try {
    const res = await fetch(`${URL_BASE}/rest/v1/reports`, {
      method: 'POST',
      headers: headers({ Prefer: 'return=minimal' }),
      body: JSON.stringify({ question_id: id, reason, note: note || null }),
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
      fetch(`${URL_BASE}/rest/v1/question_stats?select=*&question_id=eq.${id}`, { headers: headers() }).then((r) => (r.ok ? r.json() : [])),
      fetch(`${URL_BASE}/rest/v1/question_option_shares?select=chosen_choice,n&question_id=eq.${id}`, { headers: headers() }).then((r) => (r.ok ? r.json() : [])),
    ]);
    const row = totals[0] || null;
    if (!row) return null;
    return {
      attempts: Number(row.attempts || 0),
      right_pct: Number(row.correct_pct ?? (row.attempts ? (row.correct / row.attempts) * 100 : 0)),
      shares: shares.map((s) => ({ choice: String(s.chosen_choice), n: Number(s.n || 0) })),
    };
  } catch (e) {
    return null;
  }
};
