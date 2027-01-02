// حسابات الطالب: سوبابيز Auth بإيميل وباسورد.
//
// الدخول بالإيميل مش بالموبايل: التسجيل بالموبايل في سوبابيز لازمه OTP،
// والـSMS محدود على الخطة المجانية (٣٠ في الساعة). الموبايل بناخده كحقل
// تواصل في البروفايل، مش كهوية.
//
// الزائر مش محتاج أي حاجة من ده: الحل والتصفح بيشتغلوا من غيره. ده بس
// لحفظ التقدم لما الطالب يختار.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase-public.js';
import { tfetch } from './net.js';

const URL_BASE = (import.meta.env.PUBLIC_SUPABASE_URL || SUPABASE_URL || '').replace(/\/$/, '');
const KEY = import.meta.env.PUBLIC_SUPABASE_ANON_KEY || SUPABASE_ANON_KEY || '';
const SESSION_KEY = 'halha:session';

export const authEnabled = () => Boolean(URL_BASE && KEY);

// طلبات الحساب (دخول/تسجيل) هي النداء الوحيد اللي بيوقف الطالب قصاد شاشة.
// سوبابيز بترد في ~١٫٧ ثانية من نت بطيء، والمهلة العامة (net.js) ١٫٥ ثانية —
// فكانت بتقطع الطلب والطالب يقف على «بندخل…» للأبد. المهلة دي للحساب بس،
// وكل نداء تاني في الموقع لسه على ١٫٥ ثانية.
export const AUTH_TIMEOUT_MS = 10000;

// المهلة بتوصل كـAbortError، وفشل الشبكة كـTypeError — الاتنين ليهم رسالة مختلفة.
const authFailure = (e) => (e && (e.name === 'TimeoutError' || e.name === 'AbortError') ? 'timeout' : 'offline');

const readSession = () => {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
  } catch (e) {
    return null;
  }
};

const writeSession = (s) => {
  try {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else localStorage.removeItem(SESSION_KEY);
  } catch (e) {}
};

export const currentUser = () => {
  const s = readSession();
  return s && s.access_token ? s.user || null : null;
};

const post = async (path, body, token, timeoutMs) => {
  const opts = {
    method: 'POST',
    headers: {
      apikey: KEY,
      Authorization: `Bearer ${token || KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  };
  // مهلة خاصة بالطلب ده؛ من غيرها tfetch بيستخدم مهلة الموقع العامة.
  if (timeoutMs) {
    try { opts.signal = AbortSignal.timeout(timeoutMs); } catch (e) { /* متصفح قديم */ }
  }
  const res = await tfetch(`${URL_BASE}${path}`, opts);
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
};

export const signUp = async (email, password) => {
  if (!authEnabled()) return { ok: false, error: 'offline' };
  let out;
  try {
    out = await post('/auth/v1/signup', { email, password }, null, AUTH_TIMEOUT_MS);
  } catch (e) {
    return { ok: false, error: authFailure(e) };
  }
  const { ok, data } = out;
  if (!ok) return { ok: false, error: data.msg || data.error_description || data.message || 'signup_failed' };
  if (data.access_token) writeSession(data);
  return { ok: true, needsConfirm: !data.access_token, user: data.user || null };
};

export const signIn = async (email, password) => {
  if (!authEnabled()) return { ok: false, error: 'offline' };
  let out;
  try {
    out = await post('/auth/v1/token?grant_type=password', { email, password }, null, AUTH_TIMEOUT_MS);
  } catch (e) {
    return { ok: false, error: authFailure(e) };
  }
  const { ok, data } = out;
  if (!ok) return { ok: false, error: data.error_description || data.msg || 'signin_failed' };
  writeSession(data);
  return { ok: true, user: data.user || null };
};

export const signOut = () => writeSession(null);

// الخروج الحقيقي: نمسح الجلسة محليًا ونسيب طلب إلغاء للتوكن على سوبابيز.
// keepalive عشان الطلب يكمّل بعد التحويل — من غير كده المتصفح بيلغيه والجلسة
// بتفضل صالحة على السيرفر لحد ما التوكن ينتهي (ساعة).
export const signOutEverywhere = () => {
  const s = readSession();
  const t = s && s.access_token;
  writeSession(null);
  if (!t) return;
  try {
    fetch(`${URL_BASE}/auth/v1/logout`, {
      method: 'POST',
      keepalive: true,
      headers: { apikey: KEY, Authorization: `Bearer ${t}` },
    }).catch(() => {});
  } catch (e) {}
};

export const accessToken = () => {
  const s = readSession();
  return s && s.access_token ? s.access_token : null;
};

// التوكن بيعيش ساعة، ومفيش حاجة كانت بتجدده: بعد ساعة كل قراءة للبروفايل
// أو المواد بترجع 401، والميزة بتقع بصمت (فلترة المسار كانت بتعرض كل المواد).
// دي بتاخد refresh_token وتجيب توكن جديد قبل ما ينتهي.
export const freshToken = async () => {
  const s = readSession();
  if (!s || !s.access_token) return null;
  const now = Math.floor(Date.now() / 1000);
  const exp = Number(s.expires_at || 0);
  if (exp && exp - now > 90) return s.access_token;
  if (!s.refresh_token) return s.access_token;
  try {
    const res = await tfetch(`${URL_BASE}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: s.refresh_token }),
      ...slowSignal(AUTH_TIMEOUT_MS),
    });
    if (!res.ok) return s.access_token;
    const d = await res.json();
    if (!d || !d.access_token) return s.access_token;
    writeSession({
      ...s,
      access_token: d.access_token,
      refresh_token: d.refresh_token || s.refresh_token,
      expires_at: d.expires_at || (Math.floor(Date.now() / 1000) + Number(d.expires_in || 3600)),
      user: d.user || s.user,
    });
    return d.access_token;
  } catch (e) {
    return s.access_token;
  }
};

// البروفايل: الاسم والموبايل والسنة والشعبة. صف واحد لكل مستخدم.
// البروفايل بيتحفظ على الجهاز دايمًا (ودي النسخة اللي الموقع بيعتمد عليها)،
// ومحاولة الكتابة على سوبابيز بتبقى best-effort من غير ما تعطّل التسجيل.
// السبب: جدول profiles بيرجّع 401 permission denied للدور anon، وأي فشل كان
// بيسيب الطالب على الفورم برسالة «حفظ بياناتك لسه مش متاح».
const PROFILE_KEY = 'halha:profile';

const readLocalProfile = () => {
  try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'); } catch (e) { return null; }
};

export const saveProfile = async (profile) => {
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch (e) {}
  const token = accessToken();
  if (!token) return { ok: true, local: true };
  const res = await tfetch(`${URL_BASE}/rest/v1/profiles`, {
    method: 'POST',
    headers: {
      apikey: KEY,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({ ...profile, id: (currentUser() || {}).id }),
  });
  // لو الكتابة على القاعدة فشلت، البيانات محفوظة على الجهاز — مش خطأ للطالب.
  return res.ok ? { ok: true } : { ok: true, local: true, remote_error: await res.text() };
};

// المواد في الموقع معرّفة بالسلاج (physics)، والقاعدة معرّفاها بـuuid.
// من غير الترجمة دي PostgREST بيرفض الكتابة بـ22P02 (invalid input syntax
// for type uuid: "physics")، والطالب بيخلص التسجيل ومواده مش محفوظة.
let subjectMap = null;
const loadSubjectIds = async () => {
  if (subjectMap) return subjectMap;
  try {
    // select=* عشان العمود is_active ممكن يكون لسه مش موجود في بيئة قديمة؛
    // غيابه معناه «مفعّلة»، والمؤرشفة بس هي اللي بتتشال.
    const res = await tfetch(`${URL_BASE}/rest/v1/subjects?select=*`, {
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}` },
    });
    const rows = await res.json();
    if (Array.isArray(rows)) subjectMap = new Map(rows.filter((r) => r.is_active !== false).map((r) => [r.slug, r.id]));
  } catch (e) {}
  return subjectMap;
};

// المواد اللي الطالب اختارها: صف لكل مادة.
export const saveSubjects = async (slugs) => {
  const token = accessToken();
  const user = currentUser();
  if (!token || !user || !slugs || !slugs.length) return { ok: false };
  const map = await loadSubjectIds();
  if (!map || !map.size) return { ok: false, error: 'subjects_unavailable' };
  const unknown = slugs.filter((s) => !map.has(s));
  const subjectIds = slugs.filter((s) => map.has(s)).map((s) => map.get(s));
  if (!subjectIds.length) return { ok: false, error: 'unknown_subjects:' + unknown.join(','), unknown };
  const rows = subjectIds.map((sid) => ({ user_id: user.id, subject_id: sid }));
  const send = async (body) => {
    const res = await tfetch(`${URL_BASE}/rest/v1/user_subjects`, {
      method: 'POST',
      headers: {
        apikey: KEY,
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=ignore-duplicates,return=minimal',
      },
      body: JSON.stringify(body),
    });
    return { ok: res.ok, error: res.ok ? null : await res.text() };
  };
  // دفعة واحدة الأول؛ لو رفضت، صف صف — عشان مادة واحدة غلط ما تمنعش الباقي،
  // ونعرف سبب الرفض بدل ما نبلعه.
  const all = await send(rows);
  if (all.ok) return { ok: true, saved: rows.length, unknown };
  let saved = 0;
  let lastError = all.error;
  for (const row of rows) {
    const one = await send([row]);
    if (one.ok) saved += 1;
    else lastError = one.error;
  }
  return { ok: saved > 0, saved, error: lastError, unknown };
};

// القراءة. الصفحة اللي بتكتب بس هي صفحة بتكذب: من غير الدوال دي الفورم بيعرض
// القيم الافتراضية، والطالب اللي رجع يعدّل حاجة واحدة بيكتب فوق اختياره القديم.
export const loadProfile = async () => {
  const token = accessToken();
  const user = currentUser();
  if (!token || !user) return null;
  try {
    const res = await tfetch(`${URL_BASE}/rest/v1/profiles?id=eq.${user.id}&select=name,phone,year,track`, {
      headers: { apikey: KEY, Authorization: `Bearer ${token}` },
      ...(opts.timeoutMs ? slowSignal(opts.timeoutMs) : {}),
    });
    if (!res.ok) return readLocalProfile();
    const rows = await res.json();
    if (Array.isArray(rows) && rows.length) return rows[0];
    return readLocalProfile();
  } catch (e) {
    return readLocalProfile();
  }
};

// المواد المحفوظة، بترجع سلاجات (زي الفورم) مش uuid.
export const loadSubjects = async (opts = {}) => {
  const token = await freshToken();
  const user = currentUser();
  if (!token || !user) return null;
  try {
    const res = await tfetch(`${URL_BASE}/rest/v1/user_subjects?user_id=eq.${user.id}&select=subject_id`, {
      headers: { apikey: KEY, Authorization: `Bearer ${token}` },
      ...(opts.timeoutMs ? slowSignal(opts.timeoutMs) : {}),
    });
    if (!res.ok) return null;
    const rows = await res.json();
    if (!Array.isArray(rows)) return null;
    const map = await loadSubjectIds();
    if (!map) return null;
    const byId = new Map([...map.entries()].map(([slug, id]) => [id, slug]));
    return rows.map((r) => byId.get(r.subject_id)).filter(Boolean);
  } catch (e) {
    return null;
  }
};

// الحذف: أي مادة شالها الطالب لازم تخرج من القاعدة، وإلا الصفحة بتكدب تاني.
export const removeSubjects = async (slugs) => {
  const token = accessToken();
  const user = currentUser();
  if (!token || !user || !slugs || !slugs.length) return { ok: true, removed: 0 };
  const map = await loadSubjectIds();
  if (!map) return { ok: false, error: 'subjects_unavailable' };
  const ids = slugs.map((s) => map.get(s)).filter(Boolean);
  if (!ids.length) return { ok: true, removed: 0 };
  try {
    const res = await tfetch(`${URL_BASE}/rest/v1/user_subjects?user_id=eq.${user.id}&subject_id=in.(${ids.join(',')})`, {
      method: 'DELETE',
      headers: { apikey: KEY, Authorization: `Bearer ${token}`, Prefer: 'return=minimal' },
    });
    return { ok: res.ok, removed: ids.length, error: res.ok ? null : await res.text() };
  } catch (e) {
    return { ok: false, error: String(e) };
  }
};

// نقل إجابات الجهاز لحساب الطالب، مرة واحدة عند أول تسجيل.
export const claimLocalAttempts = async () => {
  const token = accessToken();
  let localKey = null;
  try { localKey = localStorage.getItem('halha:user'); } catch (e) {}
  if (!token || !localKey) return 0;
  const res = await tfetch(`${URL_BASE}/rest/v1/rpc/claim_attempts`, {
    method: 'POST',
    headers: { apikey: KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ local_key: localKey }),
  });
  if (!res.ok) return 0;
  const n = await res.json().catch(() => 0);
  return Number(n) || 0;
};

// نسيت الباسورد: سوبابيز بيبعت لينك فيه توكن في الـhash، والصفحة بتقراه
// وتخلي المستخدم يكتب باسورد جديد. مفيش باسورد بيتخزن عندنا في أي حالة.
//
// الصفحة دي آخر باب للطالب اللي نسي باسورده، فمهلتها أطول من مهلة الموقع العامة
// (net.js = ١٫٥ ثانية) ومفيش سكوت: لو مردّش، بترجع 'timeout' والصفحة بتقولها.
const RECOVER_TIMEOUT_MS = 10000;
const recoverSignal = () => {
  try { return AbortSignal.timeout(RECOVER_TIMEOUT_MS); } catch (e) { return null; }
};
const recoverFailure = (e) => (e && (e.name === 'TimeoutError' || e.name === 'AbortError') ? 'timeout' : 'offline');

export const requestPasswordReset = async (email, redirectTo) => {
  if (!authEnabled()) return { ok: false, error: 'offline' };
  const opts = {
    method: 'POST',
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, redirect_to: redirectTo }),
  };
  const sig = recoverSignal();
  if (sig) opts.signal = sig;
  let res;
  try {
    res = await tfetch(`${URL_BASE}/auth/v1/recover`, opts);
  } catch (e) {
    return { ok: false, error: recoverFailure(e) };
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { ok: false, error: data.msg || data.error_description || data.message || 'recover_failed' };
  return { ok: true };
};

// اللينك بيرجّع access_token في الـhash. بنقراه مرة واحدة ونحفظه كسيشن.
export const adoptRecoverySession = () => {
  try {
    const h = String(location.hash || '').replace(/^#/, '');
    if (!h) return false;
    const q = new URLSearchParams(h);
    const access = q.get('access_token');
    const refresh = q.get('refresh_token');
    if (!access) return false;
    writeSession({ access_token: access, refresh_token: refresh, user: null });
    history.replaceState(null, '', location.pathname + location.search);
    return true;
  } catch (e) { return false; }
};

// نفس المهلة الطويلة: ده آخر خطوة في نفس الرحلة (كتابة الباسورد الجديد).
export const updatePassword = async (password) => {
  if (!authEnabled()) return { ok: false, error: 'offline' };
  const token = accessToken();
  if (!token) return { ok: false, error: 'no_session' };
  const opts = {
    method: 'PUT',
    headers: { apikey: KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  };
  const sig = recoverSignal();
  if (sig) opts.signal = sig;
  let res;
  try {
    res = await tfetch(`${URL_BASE}/auth/v1/user`, opts);
  } catch (e) {
    return { ok: false, error: recoverFailure(e) };
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { ok: false, error: data.msg || data.message || 'update_failed' };
  return { ok: true };
};

// هل الكود موجود فعلًا في referral_codes؟ بيتسأل الداتابيز (دالة
// referral_code_exists) مش العميل، عشان الجدول مش مقروء للزوار.
// بيرجع true/false، أو null لو التحقق نفسه مش متاح (الدالة لسه مش منزّلة).
export const checkReferral = async (code) => {
  const clean = String(code || '').trim().toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 40);
  if (!clean) return null;
  try {
    const res = await tfetch(`${URL_BASE}/rest/v1/rpc/referral_code_exists`, {
      method: 'POST',
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ c: clean }),
    });
    if (!res.ok) return null;
    const v = await res.json().catch(() => null);
    return typeof v === 'boolean' ? v : null;
  } catch (e) {
    return null;
  }
};

// كود الدعوة اللي الطالب بيكتبه بنفسه. بيتحفظ في metadata بتاعة المستخدم،
// وبيغلب الكود اللي جاي من الرابط عشان ده اللي هو كتبه بإيده.
export const saveReferral = async (code) => {
  const token = accessToken();
  const clean = String(code || '').trim().toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 40);
  if (!token || !clean) return { ok: false };
  try {
    const res = await tfetch(`${URL_BASE}/auth/v1/user`, {
      method: 'PUT',
      headers: { apikey: KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: { referral_code: clean } }),
    });
    return { ok: res.ok, code: clean };
  } catch (e) {
    return { ok: false, code: clean };
  }
};
