// تقسيم الشرح لخطوات. كان جوه content.auto.js اللي بيستورد السنابشوت كله (١٧ ميجا)،
// وصفحات الأسئلة بقت SSR فمش هينفع تشيله. الملف ده مستقل عشان الاتنين يستخدموه.
export const splitSteps = (text) => {
  const raw = String(text || '').trim();
  if (!raw) return [];
  const clean = (line) => line.replace(/^\s*[٠-٩0-9]{1,2}\s*[).\-–]\s*/, '').trim();
  let parts = raw.split(/\n+/).map(clean).filter(Boolean);
  if (parts.length === 1 && parts[0].length > 90) {
    const one = parts[0];
    const bySentence = one
      .split(/(?<=[.!؟؛])\s+/)
      .map((x) => x.trim())
      .filter(Boolean);
    if (bySentence.length > 1) parts = bySentence;
  }
  return parts.length ? parts : [raw];
};
