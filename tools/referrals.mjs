#!/usr/bin/env node
// The referral dashboard: which centre a browser came from, and how many.
//
// It is a generated file rather than a page on the site, because the site has no
// login: a page anyone can open is not admin-only. This reads with the service
// key, writes one self-contained HTML file, and never touches the public site.
//
//   SUPABASE_SERVICE_KEY=... node tools/referrals.mjs --out referrals.html
//   SUPABASE_SERVICE_KEY=... node tools/referrals.mjs --csv referrals.csv
//   SUPABASE_SERVICE_KEY=... node tools/referrals.mjs --move <user_key> --to <code> --note "why" --by "who"
//
// Moving a browser is append-only: it writes a row in attribution_overrides and
// never edits history. If a centre disputes a number, those rows are the answer.
import fs from 'node:fs';

const URL_BASE = (process.env.SUPABASE_URL || 'https://ylsxufyurxyfojgwywbg.supabase.co').replace(/\/$/, '');
const KEY = process.env.SUPABASE_SERVICE_KEY || '';

const args = process.argv.slice(2);
const flag = (name, fallback = null) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback;
};
const has = (name) => args.includes(`--${name}`);

if (!KEY) {
  console.error('SUPABASE_SERVICE_KEY is not set. These numbers are admin-only, so the anon key cannot read them.');
  process.exit(1);
}

const headers = (extra = {}) => ({ apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', ...extra });

const get = async (path) => {
  const res = await fetch(`${URL_BASE}/rest/v1/${path}`, { headers: headers() });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
  return res.json();
};

const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = (n) => String(n ?? 0).replace(/[0-9]/g, (d) => AR[+d]);
const when = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const move = async () => {
  const userKey = flag('move');
  const to = (flag('to') || '').trim().toLowerCase();
  if (!userKey || !to) {
    console.error('usage: --move <user_key> --to <code> [--note "why"] [--by "who"]');
    process.exit(1);
  }
  const before = await get(`attempts?select=referral_code&user_key=eq.${encodeURIComponent(userKey)}&referral_code=not.is.null&limit=1`);
  const row = { user_key: userKey, code: to, moved_from: before[0] ? String(before[0].referral_code).toLowerCase() : null, moved_by: flag('by'), note: flag('note') };
  const res = await fetch(`${URL_BASE}/rest/v1/attribution_overrides`, { method: 'POST', headers: headers({ Prefer: 'return=minimal' }), body: JSON.stringify(row) });
  if (!res.ok) {
    console.error(`could not record the move: ${res.status} ${await res.text()}`);
    process.exit(1);
  }
  console.log(`moved ${userKey} to ${to}${row.moved_from ? ` (was ${row.moved_from})` : ''}${row.note ? ` — ${row.note}` : ''}`);
};

// 24 bytes of randomness, hex: long enough that guessing is not a strategy.
const newToken = () => [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');

const createCode = async () => {
  const code = (flag('new-code') || '').trim().toLowerCase();
  const label = flag('label');
  if (!code || !label) {
    console.error('usage: --new-code <code> --label "اسم المركز" [--contact ...] [--note ...]');
    process.exit(1);
  }
  const row = { code, label, contact: flag('contact'), note: flag('note'), token: newToken() };
  const res = await fetch(`${URL_BASE}/rest/v1/referral_codes`, { method: 'POST', headers: headers({ Prefer: 'return=representation' }), body: JSON.stringify(row) });
  if (!res.ok) {
    console.error(`could not create ${code}: ${res.status} ${await res.text()}`);
    process.exit(1);
  }
  const [created] = await res.json();
  console.log(`created ${code} for ${label}`);
  console.log(`centre link: /c/?t=${created.token}`);
};

const rotate = async () => {
  const code = (flag('rotate') || '').trim().toLowerCase();
  if (!code) {
    console.error('usage: --rotate <code>');
    process.exit(1);
  }
  const token = newToken();
  const res = await fetch(`${URL_BASE}/rest/v1/referral_codes?code=eq.${encodeURIComponent(code)}`, {
    method: 'PATCH', headers: headers({ Prefer: 'return=representation' }), body: JSON.stringify({ token }),
  });
  if (!res.ok) {
    console.error(`could not rotate ${code}: ${res.status} ${await res.text()}`);
    process.exit(1);
  }
  const rows = await res.json();
  if (!rows.length) {
    console.error(`no code named ${code}`);
    process.exit(1);
  }
  console.log(`rotated ${code}; the old link stops working now`);
  console.log(`centre link: /c/?t=${token}`);
};

const main = async () => {
  if (has('move')) return move();
  if (has('new-code')) return createCode();
  if (has('rotate')) return rotate();

  const [counts, unknown, codes, overrides] = await Promise.all([
    get('referral_counts?select=*'),
    get('referral_unknown?select=*'),
    get('referral_codes?select=code,label,token,active&order=label'),
    get('attribution_overrides?select=*&order=moved_at.desc&limit=50'),
  ]);
  const linkOf = new Map(codes.map((c) => [String(c.code).toLowerCase(), c.token ? `/c/?t=${c.token}` : null]));

  // Per-code browser lists, for the drill-down. Aggregated in the tool, not the view,
  // because a view per code would be one query per row.
  const perCode = new Map();
  for (const row of counts) {
    const rows = await get(`attempts?select=user_key,created_at,referral_code&referral_code=eq.${encodeURIComponent(row.code)}&order=created_at.desc&limit=1000`);
    const byUser = new Map();
    for (const r of rows) {
      const u = byUser.get(r.user_key) || { user_key: r.user_key, answers: 0, first: r.created_at, last: r.created_at };
      u.answers += 1;
      if (r.created_at < u.first) u.first = r.created_at;
      if (r.created_at > u.last) u.last = r.created_at;
      byUser.set(r.user_key, u);
    }
    perCode.set(row.code, [...byUser.values()].sort((a, b) => b.answers - a.answers));
  }

  const csv = has('csv');
  if (csv) {
    const lines = [['code', 'label', 'browsers', 'answers', 'first_seen', 'last_seen', 'unknown_code'].join(',')];
    for (const r of counts) lines.push([r.code, `"${(r.label || '').replace(/"/g, '""')}"`, r.browsers, r.answers, r.first_seen, r.last_seen, r.unknown_code].join(','));
    const out = flag('out') || 'referrals.csv';
    fs.writeFileSync(out, `${lines.join('\n')}\n`, 'utf8');
    console.log(`${counts.length} codes written to ${out}`);
    return;
  }

  const totalBrowsers = counts.filter((c) => !c.unknown_code).reduce((n, c) => n + Number(c.browsers || 0), 0);
  const rowsHtml = counts.length
    ? counts.map((c) => `
      <tr class="${c.unknown_code ? 'unknown' : ''}">
        <td class="mono">${c.code}</td>
        <td>${c.label ? c.label : '<span class="muted">كود مش في القايمة</span>'}</td>
        <td class="num">${ar(c.browsers)}</td>
        <td class="num">${ar(c.answers)}</td>
        <td class="num muted">${when(c.first_seen)}</td>
        <td class="num muted">${when(c.last_seen)}</td>
        <td class="mono muted">${linkOf.get(String(c.code).toLowerCase()) ? `<a href="${linkOf.get(String(c.code).toLowerCase())}">${String(linkOf.get(String(c.code).toLowerCase())).slice(0, 16)}…</a>` : '—'}</td>
      </tr>
      <tr class="drill"><td colspan="6">
        ${(perCode.get(c.code) || []).map((u) => `<span class="browser mono" title="${u.user_key}">${u.user_key.slice(0, 8)} · ${ar(u.answers)} إجابة · ${when(u.last)}</span>`).join('') || '<span class="muted">لسه مفيش إجابات على الكود ده</span>'}
      </td></tr>`).join('')
    : `<tr><td colspan="6" class="empty">
        <b>لسه مفيش كود واحد اتستخدم.</b>
        <span>لما طالب يفتح الموقع بلينك فيه كود ويجاوب سؤال، الكود هيظهر هنا.</span>
      </td></tr>`;

  const html = `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>أكواد الدعوة — حلّها</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
:root{--ink:#14201D;--ink2:#5A6763;--line:#DFE3E1;--fill:#F6F8F7;--accent:#0E7C66}
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:"Plex Arabic",system-ui,sans-serif;color:var(--ink);background:#fff;padding:28px 22px;line-height:1.6}
h1{font-size:22px;margin-bottom:4px}
.sub{color:var(--ink2);font-size:13px;margin-bottom:18px}
.note{background:var(--fill);border:1px solid var(--line);border-radius:10px;padding:10px 12px;font-size:13px;margin-bottom:18px}
table{width:100%;border-collapse:collapse;font-size:14px}
th{text-align:right;font-size:12px;color:var(--ink2);font-weight:600;padding:8px 10px;border-bottom:1px solid var(--line)}
td{padding:9px 10px;border-bottom:1px solid var(--line);vertical-align:top}
tr.drill td{background:var(--fill);border-bottom:1px solid var(--line);padding:8px 10px}
tr.unknown td:first-child{border-inline-start:3px solid #C9A227}
.num{font-variant-numeric:tabular-nums;white-space:nowrap}
.mono{font-family:ui-monospace,monospace;font-size:12.5px}
.muted{color:var(--ink2)}
.empty{text-align:center;padding:34px 10px;color:var(--ink2)}
.empty b{display:block;color:var(--ink);margin-bottom:6px}
.empty span{font-size:13px}
.browser{display:inline-block;background:#fff;border:1px solid var(--line);border-radius:8px;padding:2px 8px;margin:2px 4px 2px 0;font-size:12px}
.tot{font-size:13px;color:var(--ink2);margin-top:14px}
</style></head><body>
<h1>أكواد الدعوة</h1>
<div class="sub">مين جاي من كود مين · ${counts.length ? `${ar(counts.length)} كود` : 'مفيش بيانات لسه'}</div>
<div class="note">العدد ده <b>أجهزة</b> مش طلبة: جهازين = ٢، ولو الطالب مسح بيانات الموقع يبقى ٣. والجهاز بيتحسب أول ما يجاوب سؤال، مش لما يسجل، لأن مفيش تسجيل في الموقع.</div>
<table>
<thead><tr><th>الكود</th><th>المركز / المدرس</th><th>أجهزة</th><th>إجابات</th><th>أول ظهور</th><th>آخر ظهور</th><th>لينك المركز</th></tr></thead>
<tbody>${rowsHtml}</tbody></table>
<div class="tot">${counts.length ? `إجمالي الأجهزة من أكواد معروفة: ${ar(totalBrowsers)}` : ''}</div>
${unknown.length ? `<h2 style="font-size:16px;margin:22px 0 8px">أكواد مستخدمة ومش في القايمة (${ar(unknown.length)})</h2>
<table><thead><tr><th>الكود</th><th>أجهزة</th><th>إجابات</th><th>آخر ظهور</th></tr></thead><tbody>
${unknown.map((u) => `<tr class="unknown"><td class="mono">${u.code}</td><td class="num">${ar(u.browsers)}</td><td class="num">${ar(u.answers)}</td><td class="num muted">${when(u.last_seen)}</td></tr>`).join('')}
</tbody></table>` : ''}
${overrides.length ? `<h2 style="font-size:16px;margin:22px 0 8px">نقل أجهزة (${ar(overrides.length)})</h2>
<table><thead><tr><th>الجهاز</th><th>من</th><th>إلى</th><th>إمتى</th><th>بواسطة</th><th>ملاحظة</th></tr></thead><tbody>
${overrides.map((o) => `<tr><td class="mono">${String(o.user_key).slice(0, 8)}</td><td class="mono">${o.moved_from || '—'}</td><td class="mono">${o.code}</td><td class="num muted">${when(o.moved_at)}</td><td>${o.moved_by || '—'}</td><td class="muted">${o.note || '—'}</td></tr>`).join('')}
</tbody></table>` : ''}
</body></html>`;

  const out = flag('out') || 'referrals.html';
  fs.writeFileSync(out, html, 'utf8');
  console.log(`${counts.length} codes, ${unknown.length} unknown, ${overrides.length} moves -> ${out}`);
};

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
