// الإظهار الحيّ: بيتنادى مرة في كل صفحة.
//
// البناء بيحط `data-vkey` على كل عنصر مربوط، و`hidden` + `data-rel` على
// المخفي/المجدول. هنا بنقرا إعدادات الأدمن من `admin_settings` (لو الشبكة
// رجّعت) وبنطبّقها على الصفحة على طول — يعني تغيير من اللوحة بيبان للطلبة
// من غير بناء جديد. لو الشبكة فشلت، اللي البناء كتبه هو اللي شغال.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase-public.js';
import { tfetch } from './net.js';

const SETTINGS_KEY = 'visibility';
const NEW_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

const addBadge = (el) => {
  if (!el || !el.parentNode) return;
  if (el.nextElementSibling && el.nextElementSibling.classList.contains('v-new')) return;
  const b = document.createElement('span');
  b.className = 'v-new';
  b.textContent = 'نزل جديد';
  el.insertAdjacentElement('afterend', b);
};

const paint = (el, v) => {
  const key = el.getAttribute('data-vkey');
  const live = v && v[key] ? v[key] : null;
  const baked = { hidden: el.hasAttribute('hidden'), releaseAt: el.getAttribute('data-rel') || '' };
  const hidden = live ? live.hidden === true : baked.hidden;
  const rel = live && live.releaseAt ? String(live.releaseAt) : baked.releaseAt;
  if (!hidden) { el.hidden = false; return; }
  const at = rel ? Date.parse(rel) : NaN;
  if (Number.isFinite(at) && Date.now() >= at) {
    el.hidden = false;
    if (Date.now() - at < NEW_WINDOW_MS) addBadge(el);
  } else {
    el.hidden = true;
  }
};

export const applyVisibility = (settings) => {
  const items = (settings && settings.items) || {};
  document.querySelectorAll('[data-vkey]').forEach((el) => paint(el, items));
};

export const loadSettings = async () => {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return null;
  try {
    const res = await tfetch(`${SUPABASE_URL}/rest/v1/admin_settings?key=eq.${SETTINGS_KEY}&select=value`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      signal: (() => { try { return AbortSignal.timeout(8000); } catch (e) { return undefined; } })(),
    });
    if (!res.ok) return null;
    const rows = await res.json();
    const val = rows && rows[0] && rows[0].value;
    return val && typeof val === 'object' ? val : null;
  } catch (e) {
    return null;
  }
};

export const initVisibility = async () => {
  applyVisibility(null); // اللي البناء كتبه الأول
  const live = await loadSettings();
  if (live) applyVisibility(live);
};
