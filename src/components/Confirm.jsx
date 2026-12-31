// نافذة تأكيد بشكل الموقع بدل window.confirm (اللي بيطلع نافذة المتصفح
// الافتراضية، وشكلها مختلف على iOS وبتكسر إحساس الموقع).
// الاستخدام: if (!(await askConfirm('تسلّم برضه؟'))) return;
// بترجّع Promise<boolean>، ومفيش أي اعتماد على CSS خارجي — الأنماط inline
// عشان تشتغل في أي صفحة من غير ما نحتاج نستورد ملف.

const FONT = 'inherit';

export function askConfirm(message, { ok = 'أيوه', cancel = 'رجوع', title = 'تأكيد' } = {}) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.style.cssText = [
      'position:fixed', 'inset:0', 'z-index:2147483000',
      'display:flex', 'align-items:center', 'justify-content:center',
      'padding:20px', 'background:rgba(6,12,26,.55)', 'backdrop-filter:blur(2px)',
      'font-family:' + FONT,
    ].join(';');

    const card = document.createElement('div');
    card.style.cssText = [
      'width:min(420px,100%)', 'background:var(--surface,#fff)', 'color:var(--ink,#0B1730)',
      'border:1px solid var(--border,#DDE4EF)', 'border-radius:18px',
      'box-shadow:0 24px 60px -24px rgba(0,0,0,.45)', 'padding:20px 20px 16px',
      'text-align:start', 'direction:rtl',
    ].join(';');

    const h = document.createElement('p');
    h.textContent = title;
    h.style.cssText = 'margin:0 0 8px;font-weight:700;font-size:1.05rem;font-family:inherit';

    const p = document.createElement('p');
    p.textContent = message;
    p.style.cssText = 'margin:0 0 16px;font-size:.95rem;line-height:1.7;color:var(--ink2,#4B5B78);font-family:inherit';

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:10px;justify-content:flex-start;flex-wrap:wrap';

    const mk = (label, primary) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.style.cssText = [
        'min-height:44px', 'padding:0 18px', 'border-radius:12px', 'font-family:inherit',
        'font-size:.95rem', 'font-weight:600', 'cursor:pointer',
        primary
          ? 'background:var(--primary,#1543B0);color:#fff;border:1px solid var(--primary,#1543B0)'
          : 'background:transparent;color:var(--ink,#0B1730);border:1px solid var(--border,#DDE4EF)',
      ].join(';');
      return b;
    };

    const okBtn = mk(ok, true);
    const cancelBtn = mk(cancel, false);
    row.append(okBtn, cancelBtn);
    card.append(h, p, row);
    wrap.append(card);
    document.body.append(wrap);
    okBtn.focus();

    const done = (val) => {
      document.removeEventListener('keydown', onKey, true);
      wrap.remove();
      resolve(val);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); done(false); }
      if (e.key === 'Enter') { e.preventDefault(); done(true); }
    };
    okBtn.addEventListener('click', () => done(true));
    cancelBtn.addEventListener('click', () => done(false));
    wrap.addEventListener('click', (e) => { if (e.target === wrap) done(false); });
    document.addEventListener('keydown', onKey, true);
  });
}

export default askConfirm;
